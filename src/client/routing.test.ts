import { describe, expect, it } from "vitest";
import { detailHash, parseHash, searchHash } from "./routing.js";

describe("routing", () => {
  it("parses search and detail hashes including encoded ids", () => {
    expect(parseHash("#/")).toEqual({ name: "search" });
    expect(parseHash("#/f/F-10327")).toEqual({
      name: "detail",
      id: "F-10327",
    });
    expect(parseHash(detailHash("F-10578#1"))).toEqual({
      name: "detail",
      id: "F-10578#1",
    });
    expect(searchHash()).toBe("#/");
  });
});
