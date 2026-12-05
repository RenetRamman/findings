import { describe, expect, it } from "vitest";
import {
  inferTypeFromEntity,
  normalizeCaseIds,
  normalizeDeclaredType,
  normalizeFinding,
  normalizeObservedAt,
  toSafeSourceUrl,
} from "./normalize.js";
import type { RawFinding } from "./types.js";

function raw(partial: Partial<RawFinding> & Pick<RawFinding, "id">): RawFinding {
  return {
    entity: "example.test",
    type: "domain",
    sourceUrl: "https://archive.example/1",
    caseId: "C-101",
    observedAt: "2026-09-10T14:11:30+03:00",
    notes: "note",
    ...partial,
  };
}

describe("normalizeDeclaredType", () => {
  it("maps synonyms and flags reformatting", () => {
    expect(normalizeDeclaredType("ipv4").type).toBe("ip");
    expect(normalizeDeclaredType(" email ").type).toBe("email");
    expect(normalizeDeclaredType("Domain").type).toBe("domain");
    expect(normalizeDeclaredType("ip").warnings).toEqual([]);
  });
});

describe("inferTypeFromEntity", () => {
  it("detects strong shapes only", () => {
    expect(inferTypeFromEntity("198.51.100.46")).toBe("ip");
    expect(inferTypeFromEntity("user@host.test")).toBe("email");
    expect(inferTypeFromEntity("sable-nimbus.test")).toBe("domain");
    expect(
      inferTypeFromEntity("0x502ed0bf2a35bc83220658a70a09f2d4b69fc2d0"),
    ).toBe("wallet");
    expect(inferTypeFromEntity("Öökull")).toBeNull();
    expect(inferTypeFromEntity("pixel_ember17")).toBeNull();
    expect(inferTypeFromEntity("@")).toBeNull();
    expect(inferTypeFromEntity("@host")).toBeNull();
    expect(inferTypeFromEntity("https://user@host.test/path")).toBeNull();
  });
});

describe("normalizeCaseIds", () => {
  it("supports string, array, and null", () => {
    expect(normalizeCaseIds(" c-117 ").caseIds).toEqual(["C-117"]);
    expect(normalizeCaseIds(["C-104", "C-122"]).caseIds).toEqual([
      "C-104",
      "C-122",
    ]);
    expect(normalizeCaseIds(null).caseIds).toEqual([]);
    expect(normalizeCaseIds(null).warnings[0]?.code).toBe("unassigned_case");
  });

  it("treats blank case strings as unassigned", () => {
    expect(normalizeCaseIds("   ").caseIds).toEqual([]);
    expect(normalizeCaseIds("   ").warnings[0]?.code).toBe("unassigned_case");
    expect(normalizeCaseIds(["", "  ", "c-101"]).caseIds).toEqual(["C-101"]);
  });
});

describe("normalizeObservedAt", () => {
  it("normalizes offset strings and unix milliseconds to UTC ISO", () => {
    expect(normalizeObservedAt("2026-09-10T14:11:30+03:00")).toBe(
      "2026-09-10T11:11:30.000Z",
    );
    expect(normalizeObservedAt(1790590460000)).toBe(
      new Date(1790590460000).toISOString(),
    );
  });

  it("rejects local, partial, and unparseable timestamps", () => {
    expect(() => normalizeObservedAt("not-a-date")).toThrow(/Unsupported/);
    expect(() => normalizeObservedAt("2026-09-10T14:11:30")).toThrow(
      /Unsupported/,
    );
    expect(() => normalizeObservedAt("2026")).toThrow(/Unsupported/);
    expect(() => normalizeObservedAt("2026-09-10")).toThrow(/Unsupported/);
  });
});

describe("toSafeSourceUrl", () => {
  it("allows only absolute http(s)", () => {
    expect(toSafeSourceUrl("https://archive.example/1")).toBe(
      "https://archive.example/1",
    );
    expect(toSafeSourceUrl("data:text/html,<h1>hi</h1>")).toBeNull();
    expect(toSafeSourceUrl("javascript:alert(1)")).toBeNull();
    expect(toSafeSourceUrl("forum.example/thread/88")).toBeNull();
    expect(toSafeSourceUrl("")).toBeNull();
  });
});

describe("normalizeFinding", () => {
  it("preserves originals and trims entity", () => {
    const finding = normalizeFinding(
      raw({
        id: "F-1",
        entity: "  Öökull ",
        type: "alias",
        notes: null,
      }),
      "F-1",
    );

    expect(finding.entity).toBe("Öökull");
    expect(finding.originalEntity).toBe("  Öökull ");
    expect(finding.notes).toBeNull();
    expect(finding.original.notes).toBeNull();
  });

  it("flags declared/inferred type mismatches without overwriting type", () => {
    const finding = normalizeFinding(
      raw({
        id: "F-10788",
        entity: "tundra-ember.test",
        type: "ipv4",
      }),
      "F-10788",
    );

    expect(finding.type).toBe("ip");
    expect(finding.inferredType).toBe("domain");
    expect(
      finding.warnings.some((w) => w.code === "declared_type_entity_mismatch"),
    ).toBe(true);
  });
});
