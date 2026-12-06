import { describe, expect, it } from "vitest";
import { detailHash, parseHash, searchHash } from "./routing.js";

describe("routing", () => {
  it("parses search and detail hashes including encoded ids", () => {
    expect(parseHash("#/")).toEqual({
      name: "search",
      q: "",
      type: "",
      offset: 0,
    });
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

  it("round-trips search query, type, and offset in the hash", () => {
    const hash = searchHash({ q: "õngitsus", type: "email", offset: 50 });
    expect(hash).toBe("#/?q=%C3%B5ngitsus&type=email&offset=50");
    expect(parseHash(hash)).toEqual({
      name: "search",
      q: "õngitsus",
      type: "email",
      offset: 50,
    });
  });

  it("ignores invalid offsets", () => {
    expect(parseHash("#/?offset=-3")).toEqual({
      name: "search",
      q: "",
      type: "",
      offset: 0,
    });
    expect(parseHash("#/?offset=nope")).toEqual({
      name: "search",
      q: "",
      type: "",
      offset: 0,
    });
  });
});
