import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  AmbiguousFindingIdError,
  FindingNotFoundError,
} from "./errors.js";
import { buildFindingsRepositoryFromData } from "./repository.js";

const DATA_PATH = path.resolve(process.cwd(), "data/findings.json");

function loadRepo() {
  const json = JSON.parse(readFileSync(DATA_PATH, "utf8")) as unknown;
  return buildFindingsRepositoryFromData(json);
}

describe("findings repository (full dataset)", () => {
  it("loads all records without dropping evidence", () => {
    const repo = loadRepo();

    expect(repo.size).toBe(1032);
    expect(repo.meta.count).toBe(1032);
    expect(repo.list()).toHaveLength(1032);

    const originalIds = new Set(repo.list().map((f) => f.originalId));
    expect(originalIds.size).toBe(1030);

    const cases = repo.listCases();
    expect(cases).toHaveLength(40);
    expect(cases[0]?.caseId).toBe("C-101");
    expect(cases[39]?.caseId).toBe("C-140");
  });

  it("assigns unique application IDs for conflicting source IDs", () => {
    const repo = loadRepo();

    const conflictA = repo.getByOriginalId("F-10578");
    const conflictB = repo.getByOriginalId("F-10401");
    expect(conflictA.map((f) => f.id).sort()).toEqual([
      "F-10578#1",
      "F-10578#2",
    ]);
    expect(conflictB.map((f) => f.id).sort()).toEqual([
      "F-10401#1",
      "F-10401#2",
    ]);

    expect(() => repo.getById("F-10578")).toThrow(AmbiguousFindingIdError);
    expect(() => repo.getById("F-10401")).toThrow(AmbiguousFindingIdError);
    expect(repo.getById("F-10578#1").entity).toBe(
      "0x502ed0bf2a35bc83220658a70a09f2d4b69fc2d0",
    );
    expect(repo.getById("F-10578#2").entity).toBe("sable-nimbus.test");
  });

  it("preserves null/missing notes and unsafe URLs as non-linkable", () => {
    const repo = loadRepo();

    const missingOrNullNotes = repo.list().filter((f) => f.notes === null);
    expect(missingOrNullNotes.length).toBe(7);

    for (const id of ["F-10748", "F-10968", "F-10930", "F-10381"] as const) {
      const finding = repo.getById(id);
      expect(finding.safeSourceUrl).toBeNull();
      expect(
        finding.warnings.some((w) => w.code === "unsafe_source_url"),
      ).toBe(true);
    }
  });

  it("normalizes messy cases and timestamps", () => {
    const repo = loadRepo();

    expect(repo.getById("F-10335").caseIds).toEqual(["C-117"]);
    expect(repo.getById("F-10906").caseIds).toEqual(["C-104", "C-122"]);
    expect(repo.getById("F-10767").caseIds).toEqual([]);

    expect(repo.getById("F-10327").observedAt).toBe(
      "2026-09-10T11:11:30.000Z",
    );
    expect(repo.getById("F-10423").originalObservedAt).toBe(1790590460000);
    expect(repo.getById("F-10423").observedAt).toBe(
      new Date(1790590460000).toISOString(),
    );
  });

  it("looks up unique IDs and rejects unknown IDs", () => {
    const repo = loadRepo();
    expect(repo.getById("F-10327").originalId).toBe("F-10327");
    expect(() => repo.getById("F-does-not-exist")).toThrow(
      FindingNotFoundError,
    );
  });

  it("flags the audit duplicate pairs without dropping records", () => {
    const repo = loadRepo();
    expect(repo.size).toBe(1032);

    const flagged = repo.list().filter((f) => f.possibleDuplicateIds.length > 0);
    // 30 pairs => 60 flagged findings
    expect(flagged).toHaveLength(60);

    expect(repo.getById("F-10233").possibleDuplicateIds).toEqual(["F-20001"]);
    expect(repo.getById("F-20001").possibleDuplicateIds).toEqual(["F-10233"]);
    expect(repo.getById("F-10232").possibleDuplicateIds).toEqual(["F-20000"]);
    expect(repo.getById("F-10845").possibleDuplicateIds).toEqual(["F-20028"]);
    expect(
      repo
        .getById("F-20028")
        .warnings.some((w) => w.code === "possible_duplicate"),
    ).toBe(true);
  });
});
