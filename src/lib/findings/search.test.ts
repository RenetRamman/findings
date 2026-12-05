import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeFinding } from "./normalize.js";
import {
  buildFindingsRepositoryFromData,
  createFindingsRepository,
} from "./repository.js";
import {
  createFindingsService,
  InvalidSearchParamsError,
  MAX_SEARCH_LIMIT,
} from "./search.js";
import type { RawFinding } from "./types.js";

const DATA_PATH = path.resolve(process.cwd(), "data/findings.json");

function raw(
  partial: Partial<RawFinding> & Pick<RawFinding, "id" | "entity">,
): RawFinding {
  return {
    type: "alias",
    sourceUrl: "https://archive.example/1",
    caseId: "C-101",
    observedAt: "2026-09-10T12:00:00Z",
    notes: null,
    ...partial,
  };
}

function serviceFromRaws(rows: RawFinding[]) {
  const findings = rows.map((row, index) =>
    normalizeFinding(row, row.id || `id-${index}`),
  );
  return createFindingsService(createFindingsRepository(findings));
}

describe("createFindingsService", () => {
  it("ranks exact, prefix, entity substring, then notes", () => {
    const service = serviceFromRaws([
      raw({
        id: "note-hit",
        entity: "unrelated",
        notes: "seen pixel here",
        observedAt: "2026-09-10T12:00:00Z",
      }),
      raw({
        id: "substr",
        entity: "the-pixel-core",
        observedAt: "2026-09-11T12:00:00Z",
      }),
      raw({
        id: "prefix",
        entity: "pixel-extra",
        observedAt: "2026-09-12T12:00:00Z",
      }),
      raw({
        id: "exact",
        entity: "pixel",
        observedAt: "2026-09-09T12:00:00Z",
      }),
    ]);

    const { hits } = service.search({ q: "pixel" });
    expect(hits.map((hit) => hit.finding.id)).toEqual([
      "exact",
      "prefix",
      "substr",
      "note-hit",
    ]);
  });

  it("prefers accent-sensitive matches within the same rank class", () => {
    const service = serviceFromRaws([
      raw({
        id: "folded",
        entity: "Öökull",
        observedAt: "2026-09-12T12:00:00Z",
      }),
      raw({
        id: "sensitive",
        entity: "ookull",
        observedAt: "2026-09-11T12:00:00Z",
      }),
    ]);

    const { hits } = service.search({ q: "ookull" });
    expect(hits.map((hit) => hit.finding.id)).toEqual([
      "sensitive",
      "folded",
    ]);
    expect(hits[0]?.matches[0]?.accentSensitive).toBe(true);
    expect(hits[1]?.matches[0]?.accentSensitive).toBe(false);
  });

  it("matches partial technical identifiers and preserves punctuation", () => {
    const service = serviceFromRaws([
      raw({
        id: "ip",
        entity: "198.51.100.46",
        type: "ip",
      }),
      raw({
        id: "mail",
        entity: "tundra.pixel@harbor-drift.test",
        type: "email",
      }),
    ]);

    expect(service.search({ q: "51.100" }).hits[0]?.finding.id).toBe("ip");
    expect(service.search({ q: "pixel@harbor" }).hits[0]?.finding.id).toBe(
      "mail",
    );
  });

  it("supports empty query browse with filters and stable ordering", () => {
    const service = serviceFromRaws([
      raw({
        id: "a",
        entity: "one",
        type: "domain",
        caseId: "C-101",
        observedAt: "2026-09-10T12:00:00Z",
      }),
      raw({
        id: "b",
        entity: "two",
        type: "domain",
        caseId: "C-102",
        observedAt: "2026-09-12T12:00:00Z",
      }),
      raw({
        id: "c",
        entity: "three",
        type: "ip",
        caseId: "C-101",
        observedAt: "2026-09-11T12:00:00Z",
      }),
    ]);

    const browsed = service.search({ q: "  " });
    expect(browsed.hits.map((hit) => hit.finding.id)).toEqual([
      "b",
      "c",
      "a",
    ]);
    expect(browsed.hits.every((hit) => hit.matches.length === 0)).toBe(true);

    const filtered = service.search({ type: "domain", caseId: "c-101" });
    expect(filtered.hits.map((hit) => hit.finding.id)).toEqual(["a"]);
  });

  it("handles null notes and does not translate across languages", () => {
    const service = serviceFromRaws([
      raw({
        id: "et",
        entity: "alias",
        notes: "Kasutaja märgiti õngitsuskampaanias.",
      }),
      raw({
        id: "en",
        entity: "alias-2",
        notes: "Seen in phishing kit config.",
      }),
      raw({
        id: "null-notes",
        entity: "alias-3",
        notes: null,
      }),
    ]);

    expect(service.search({ q: "õngitsus" }).hits.map((h) => h.finding.id)).toEqual([
      "et",
    ]);
    expect(service.search({ q: "phishing" }).hits.map((h) => h.finding.id)).toEqual([
      "en",
    ]);
    expect(service.search({ q: "alias-3" }).hits[0]?.finding.id).toBe(
      "null-notes",
    );
  });

  it("validates pagination bounds", () => {
    const service = serviceFromRaws([
      raw({ id: "a", entity: "x" }),
    ]);
    expect(() => service.search({ limit: 0 })).toThrow(InvalidSearchParamsError);
    expect(() => service.search({ limit: MAX_SEARCH_LIMIT + 1 })).toThrow(
      InvalidSearchParamsError,
    );
    expect(() => service.search({ offset: -1 })).toThrow(
      InvalidSearchParamsError,
    );
    expect(() => service.search({ type: "  " })).toThrow(
      InvalidSearchParamsError,
    );
  });

  it("searches the full dataset and paginates", () => {
    const json = JSON.parse(readFileSync(DATA_PATH, "utf8")) as unknown;
    const service = createFindingsService(
      buildFindingsRepositoryFromData(json),
    );

    const page = service.search({ q: "Öökull", limit: 5, offset: 0 });
    expect(page.total).toBeGreaterThan(0);
    expect(page.hits.length).toBeLessThanOrEqual(5);
    expect(
      page.hits.every((hit) =>
        hit.matches.some((match) => {
          const text =
            match.field === "entity"
              ? hit.finding.entity
              : (hit.finding.notes ?? "");
          return text.slice(match.start, match.end).toLocaleLowerCase("en-US")
            .includes("öökull") ||
            text.slice(match.start, match.end).toLocaleLowerCase("en-US")
              .normalize("NFD")
              .replace(/\p{M}/gu, "")
              .includes("ookull");
        }),
      ),
    ).toBe(true);

    const cases = service.listCases();
    expect(cases).toHaveLength(40);
    expect(service.getById("F-10327").entity).toBe("198.51.100.237");
  });
});
