import { describe, expect, it } from "vitest";
import {
  duplicateComparisonKey,
  normalizeUrlForDuplicateKey,
  withDuplicateIndicators,
} from "./duplicates.js";
import { normalizeFinding } from "./normalize.js";
import type { RawFinding } from "./types.js";

function raw(
  partial: Partial<RawFinding> & Pick<RawFinding, "id" | "entity">,
): RawFinding {
  return {
    type: "domain",
    sourceUrl: "https://archive.example/1",
    caseId: "C-101",
    observedAt: "2026-09-10T12:00:00Z",
    notes: "same",
    ...partial,
  };
}

describe("normalizeUrlForDuplicateKey", () => {
  it("drops utm params and trailing slashes", () => {
    expect(
      normalizeUrlForDuplicateKey(
        "https://chat.example/65984?utm_source=telegram&utm_medium=share",
      ),
    ).toBe("https://chat.example/65984");
    expect(normalizeUrlForDuplicateKey("https://chat.example/path/")).toBe(
      "https://chat.example/path",
    );
  });
});

describe("withDuplicateIndicators", () => {
  it("flags heuristic matches without merging", () => {
    const a = normalizeFinding(
      raw({
        id: "F-1",
        entity: "sable-nimbus.test",
        sourceUrl: "https://forum.example/1",
      }),
      "F-1",
    );
    const b = normalizeFinding(
      raw({
        id: "F-2",
        entity: "SABLE-NIMBUS.TEST",
        sourceUrl: "https://forum.example/1?utm_source=x",
      }),
      "F-2",
    );
    const c = normalizeFinding(
      raw({
        id: "F-3",
        entity: "other.test",
        sourceUrl: "https://forum.example/2",
      }),
      "F-3",
    );

    expect(duplicateComparisonKey(a)).toBe(duplicateComparisonKey(b));

    const annotated = withDuplicateIndicators([a, b, c]);
    expect(annotated).toHaveLength(3);
    expect(annotated[0]?.possibleDuplicateIds).toEqual(["F-2"]);
    expect(annotated[1]?.possibleDuplicateIds).toEqual(["F-1"]);
    expect(annotated[2]?.possibleDuplicateIds).toEqual([]);
    expect(
      annotated[0]?.warnings.some((w) => w.code === "possible_duplicate"),
    ).toBe(true);
  });
});
