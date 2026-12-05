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
  caseFoldedOriginEnds: number[];
  /** Accent-folded + case-folded text for Estonian-friendly retrieval. */
  accentFolded: string;
  accentFoldedOrigins: number[];
  accentFoldedOriginEnds: number[];
};

const graphemeSegmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

/** Strip combining marks after NFD (accent folding for retrieval only). */
export function foldAccents(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "");
}

type Kind = "exact" | "prefix" | "substring";

const KIND_RANK: Record<Kind, number> = {
  exact: 0,
  prefix: 1,
  substring: 2,
};

/**
 * Build search indexes that map folded characters back to original UTF-16 offsets.
 * Indexing walks grapheme clusters so combining marks stay with their base character.
 */
export function indexText(original: string): IndexedText {
  const caseFoldedParts: string[] = [];
  const caseFoldedOrigins: number[] = [];
  const caseFoldedOriginEnds: number[] = [];
  const accentFoldedParts: string[] = [];
  const accentFoldedOrigins: number[] = [];
  const accentFoldedOriginEnds: number[] = [];

  for (const { segment, index } of graphemeSegmenter.segment(original)) {
    const graphemeEnd = index + segment.length;
    const caseFoldedGrapheme = segment
      .normalize("NFC")
      .toLocaleLowerCase("en-US");

    for (let i = 0; i < caseFoldedGrapheme.length; i += 1) {
      const unit = caseFoldedGrapheme[i];
      if (unit === undefined) {
        continue;
      }
      caseFoldedParts.push(unit);
      caseFoldedOrigins.push(index);
      caseFoldedOriginEnds.push(graphemeEnd);
    }

    const accentFoldedGrapheme = foldAccents(caseFoldedGrapheme).toLocaleLowerCase(
      "en-US",
    );
    for (let i = 0; i < accentFoldedGrapheme.length; i += 1) {
      const unit = accentFoldedGrapheme[i];
      if (unit === undefined) {
        continue;
      }
      accentFoldedParts.push(unit);
      accentFoldedOrigins.push(index);
      accentFoldedOriginEnds.push(graphemeEnd);
    }
  }

  return {
    original,
    caseFolded: caseFoldedParts.join(""),
    caseFoldedOrigins,
    caseFoldedOriginEnds,
    accentFolded: accentFoldedParts.join(""),
    accentFoldedOrigins,
    accentFoldedOriginEnds,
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
  originEnds: readonly number[],
  matchStart: number,
  matchLength: number,
  accentSensitive: boolean,
): MatchSpan | null {
  if (matchLength <= 0 || matchStart < 0) {
    return null;
  }
  const first = origins[matchStart];
  const end = originEnds[matchStart + matchLength - 1];
  if (first === undefined || end === undefined) {
    return null;
  }
  return { field, start: first, end, accentSensitive };
}

export type FieldMatch = {
  span: MatchSpan;
  kind: Kind;
};

function betterMatch(a: FieldMatch, b: FieldMatch): FieldMatch {
  const kindDelta = KIND_RANK[a.kind] - KIND_RANK[b.kind];
  if (kindDelta !== 0) {
    return kindDelta < 0 ? a : b;
  }
  // Same kind: prefer accent-sensitive.
  if (a.span.accentSensitive !== b.span.accentSensitive) {
    return a.span.accentSensitive ? a : b;
  }
  return a;
}

/**
 * Find the best match of a query against indexed display text.
 * Compares accent-sensitive and accent-folded hits; stronger kinds win
 * (exact > prefix > substring), then accent-sensitive breaks ties.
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
    indexed.caseFolded,
    indexed.caseFoldedOrigins,
    indexed.caseFoldedOriginEnds,
    caseFoldedQuery,
    true,
  );

  const folded =
    accentFoldedQuery.length === 0
      ? null
      : matchAgainst(
          field,
          indexed.accentFolded,
          indexed.accentFoldedOrigins,
          indexed.accentFoldedOriginEnds,
          accentFoldedQuery,
          false,
        );

  if (sensitive && folded) {
    return betterMatch(sensitive, folded);
  }
  return sensitive ?? folded;
}

function matchAgainst(
  field: MatchField,
  haystack: string,
  origins: readonly number[],
  originEnds: readonly number[],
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
      originEnds,
      0,
      haystack.length,
      accentSensitive,
    );
    return span ? { span, kind: "exact" } : null;
  }

  if (haystack.startsWith(needle)) {
    const span = spanFromOrigins(
      field,
      origins,
      originEnds,
      0,
      needle.length,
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
    originEnds,
    index,
    needle.length,
    accentSensitive,
  );
  return span ? { span, kind: "substring" } : null;
}
