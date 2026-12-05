export type MatchField = "entity" | "notes";

export type MatchSpan = {
  field: MatchField;
  /** Inclusive UTF-16 start index in the original display string. */
  start: number;
  /** Exclusive UTF-16 end index in the original display string. */
  end: number;
  accentSensitive: boolean;
};

export type IndexedText = {
  original: string;
  /** NFC + case-folded text used for accent-sensitive matching. */
  caseFolded: string;
  caseFoldedOrigins: number[];
  /** Accent-folded + case-folded text for Estonian-friendly retrieval. */
  accentFolded: string;
  accentFoldedOrigins: number[];
};

/** Strip combining marks after NFD (accent folding for retrieval only). */
export function foldAccents(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "");
}

function codePointLength(text: string, index: number): number {
  const codePoint = text.codePointAt(index);
  if (codePoint === undefined) {
    return 1;
  }
  return codePoint > 0xffff ? 2 : 1;
}

/**
 * Build search indexes that map folded characters back to original UTF-16 offsets.
 */
export function indexText(original: string): IndexedText {
  const caseFoldedParts: string[] = [];
  const caseFoldedOrigins: number[] = [];
  const accentFoldedParts: string[] = [];
  const accentFoldedOrigins: number[] = [];

  let index = 0;
  while (index < original.length) {
    const length = codePointLength(original, index);
    const char = original.slice(index, index + length);
    const caseFoldedChar = char.normalize("NFC").toLocaleLowerCase("en-US");
    for (let i = 0; i < caseFoldedChar.length; i += 1) {
      const unit = caseFoldedChar[i];
      if (unit === undefined) {
        continue;
      }
      caseFoldedParts.push(unit);
      caseFoldedOrigins.push(index);
    }

    const accentFoldedChar = foldAccents(caseFoldedChar).toLocaleLowerCase(
      "en-US",
    );
    for (let i = 0; i < accentFoldedChar.length; i += 1) {
      const unit = accentFoldedChar[i];
      if (unit === undefined) {
        continue;
      }
      accentFoldedParts.push(unit);
      accentFoldedOrigins.push(index);
    }

    index += length;
  }

  return {
    original,
    caseFolded: caseFoldedParts.join(""),
    caseFoldedOrigins,
    accentFolded: accentFoldedParts.join(""),
    accentFoldedOrigins,
  };
}

export function normalizeQuery(query: string): {
  raw: string;
  caseFolded: string;
  accentFolded: string;
} {
  const raw = query.trim();
  const caseFolded = raw.normalize("NFC").toLocaleLowerCase("en-US");
  const accentFolded = foldAccents(caseFolded).toLocaleLowerCase("en-US");
  return { raw, caseFolded, accentFolded };
}

function spanFromOrigins(
  field: MatchField,
  origins: readonly number[],
  matchStart: number,
  matchLength: number,
  original: string,
  accentSensitive: boolean,
): MatchSpan | null {
  if (matchLength <= 0 || matchStart < 0) {
    return null;
  }
  const first = origins[matchStart];
  const lastOrigin = origins[matchStart + matchLength - 1];
  if (first === undefined || lastOrigin === undefined) {
    return null;
  }
  const end = lastOrigin + codePointLength(original, lastOrigin);
  return { field, start: first, end, accentSensitive };
}

export type FieldMatch = {
  span: MatchSpan;
  kind: "exact" | "prefix" | "substring";
};

/**
 * Find the best match of a query against indexed display text.
 * Prefers accent-sensitive hits; falls back to accent-folded retrieval.
 */
export function matchIndexedText(
  field: MatchField,
  indexed: IndexedText,
  caseFoldedQuery: string,
  accentFoldedQuery: string,
): FieldMatch | null {
  if (caseFoldedQuery.length === 0) {
    return null;
  }

  const sensitive = matchAgainst(
    field,
    indexed.original,
    indexed.caseFolded,
    indexed.caseFoldedOrigins,
    caseFoldedQuery,
    true,
  );
  if (sensitive) {
    return sensitive;
  }

  // Still try accent-folded text when the query itself has no accents
  // (e.g. "ookull" should match "Öökull").
  if (accentFoldedQuery.length === 0) {
    return null;
  }

  return matchAgainst(
    field,
    indexed.original,
    indexed.accentFolded,
    indexed.accentFoldedOrigins,
    accentFoldedQuery,
    false,
  );
}

function matchAgainst(
  field: MatchField,
  original: string,
  haystack: string,
  origins: readonly number[],
  needle: string,
  accentSensitive: boolean,
): FieldMatch | null {
  if (needle.length === 0) {
    return null;
  }

  if (haystack === needle) {
    const span = spanFromOrigins(
      field,
      origins,
      0,
      haystack.length,
      original,
      accentSensitive,
    );
    return span ? { span, kind: "exact" } : null;
  }

  if (haystack.startsWith(needle)) {
    const span = spanFromOrigins(
      field,
      origins,
      0,
      needle.length,
      original,
      accentSensitive,
    );
    return span ? { span, kind: "prefix" } : null;
  }

  const index = haystack.indexOf(needle);
  if (index === -1) {
    return null;
  }
  const span = spanFromOrigins(
    field,
    origins,
    index,
    needle.length,
    original,
    accentSensitive,
  );
  return span ? { span, kind: "substring" } : null;
}
