import { describe, expect, it } from "vitest";
import {
  foldAccents,
  indexText,
  matchIndexedText,
  normalizeQuery,
} from "./text-match.js";

describe("foldAccents / indexText", () => {
  it("folds Estonian accents and maps spans to original text", () => {
    expect(foldAccents("Öökull").toLowerCase()).toBe("ookull");

    const indexed = indexText("Öökull");
    const query = normalizeQuery("ookull");
    const match = matchIndexedText(
      "entity",
      indexed,
      query.caseFolded,
      query.accentFolded,
    );

    expect(match?.kind).toBe("exact");
    expect(match?.span.accentSensitive).toBe(false);
    expect(indexed.original.slice(match!.span.start, match!.span.end)).toBe(
      "Öökull",
    );
  });

  it("matches decomposed Unicode against composed queries", () => {
    const decomposed = "O\u0308o\u0308kull"; // Öökull in NFD
    const indexed = indexText(decomposed);
    const query = normalizeQuery("öökull");
    const match = matchIndexedText(
      "entity",
      indexed,
      query.caseFolded,
      query.accentFolded,
    );

    expect(match).not.toBeNull();
    expect(indexed.original.slice(match!.span.start, match!.span.end)).toBe(
      decomposed,
    );
  });

  it("prefers accent-sensitive spans when possible", () => {
    const indexed = indexText("õngitsus");
    const query = normalizeQuery("õngitsus");
    const match = matchIndexedText(
      "entity",
      indexed,
      query.caseFolded,
      query.accentFolded,
    );
    expect(match?.span.accentSensitive).toBe(true);
  });
});
