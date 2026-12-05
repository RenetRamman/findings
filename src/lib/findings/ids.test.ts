import { describe, expect, it } from "vitest";
import { assignApplicationIds, conflictingSourceIds } from "./ids.js";

describe("assignApplicationIds", () => {
  it("keeps unique IDs and suffixes every conflicting occurrence", () => {
    const ids = assignApplicationIds([
      "F-1",
      "F-2",
      "F-2",
      "F-3",
    ]);
    expect(ids).toEqual(["F-1", "F-2#1", "F-2#2", "F-3"]);
  });

  it("skips suffix values that already exist as source IDs", () => {
    const ids = assignApplicationIds(["A", "A", "A#1"]);
    expect(ids).toEqual(["A#2", "A#3", "A#1"]);
  });
});

describe("conflictingSourceIds", () => {
  it("returns only duplicated source IDs", () => {
    expect([...conflictingSourceIds(["a", "b", "a"])].sort()).toEqual(["a"]);
  });
});
