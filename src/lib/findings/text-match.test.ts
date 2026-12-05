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

  it("matches decomposed Unicode as accent-sensitive exact with full grapheme spans", () => {
    const decomposed = "O\u0308o\u0308kull"; // Öökull in NFD
    const indexed = indexText(decomposed);
    const query = normalizeQuery("öökull");
    const match = matchIndexedText(
      "entity",
      indexed,
      query.caseFolded,
      query.accentFolded,
    );

    expect(match?.kind).toBe("exact");
    expect(match?.span.accentSensitive).toBe(true);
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

  it("prefers a folded prefix over an accent-sensitive substring", () => {
    // Accent-sensitive finds ASCII "ookull" later in the string (substring),
    // while accent-folded matches the leading "Öökull" as a prefix.
    const indexed = indexText("Öökull and ookull");
    const query = normalizeQuery("ookull");
    const match = matchIndexedText(
      "entity",
      indexed,
      query.caseFolded,
      query.accentFolded,
    );

    expect(match?.kind).toBe("prefix");
    expect(match?.span.accentSensitive).toBe(false);
    expect(indexed.original.slice(match!.span.start, match!.span.end)).toBe(
      "Öökull",
    );
  });
});
