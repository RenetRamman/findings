import type { FindingsRepository } from "./repository.js";
import {
  indexText,
  matchIndexedText,
  normalizeQuery,
  type MatchSpan,
} from "./text-match.js";
import type { CaseSummary, Finding } from "./types.js";

export const DEFAULT_SEARCH_LIMIT = 50;
export const MAX_SEARCH_LIMIT = 100;

export type SearchParams = {
  q?: string;
  type?: string;
  caseId?: string;
  limit?: number;
  offset?: number;
};

export type SearchHit = {
  finding: Finding;
  matches: MatchSpan[];
};

export type SearchResponse = {
  total: number;
  limit: number;
  offset: number;
  hits: SearchHit[];
};

export class InvalidSearchParamsError extends Error {
  readonly code = "invalid_search_params" as const;

  constructor(message: string) {
    super(message);
    this.name = "InvalidSearchParamsError";
  }
}

type RankClass = 0 | 1 | 2 | 3;

type ScoredHit = SearchHit & {
  rankClass: RankClass;
  accentPenalty: 0 | 1;
};

type SearchDocument = {
  finding: Finding;
  entity: ReturnType<typeof indexText>;
  notes: ReturnType<typeof indexText> | null;
};

export type FindingsService = {
  search(params?: SearchParams): SearchResponse;
  getById(id: string): Finding;
  listCases(): readonly CaseSummary[];
};

function parseLimit(limit: number | undefined): number {
  if (limit === undefined) {
    return DEFAULT_SEARCH_LIMIT;
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_SEARCH_LIMIT) {
    throw new InvalidSearchParamsError(
      `limit must be an integer between 1 and ${MAX_SEARCH_LIMIT}`,
    );
  }
  return limit;
}

function parseOffset(offset: number | undefined): number {
  if (offset === undefined) {
    return 0;
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new InvalidSearchParamsError("offset must be a non-negative integer");
  }
  return offset;
}

function compareHits(a: ScoredHit, b: ScoredHit): number {
  if (a.rankClass !== b.rankClass) {
    return a.rankClass - b.rankClass;
  }
  if (a.accentPenalty !== b.accentPenalty) {
    return a.accentPenalty - b.accentPenalty;
  }
  const byTime = b.finding.observedAt.localeCompare(a.finding.observedAt);
  if (byTime !== 0) {
    return byTime;
  }
  return a.finding.id.localeCompare(b.finding.id);
}

function scoreDocument(
  document: SearchDocument,
  caseFoldedQuery: string,
  accentFoldedQuery: string,
): ScoredHit | null {
  const matches: MatchSpan[] = [];
  let rankClass: RankClass | null = null;
  let accentPenalty: 0 | 1 = 1;

  const entityMatch = matchIndexedText(
    "entity",
    document.entity,
    caseFoldedQuery,
    accentFoldedQuery,
  );
  if (entityMatch) {
    matches.push(entityMatch.span);
    rankClass =
      entityMatch.kind === "exact"
        ? 0
        : entityMatch.kind === "prefix"
          ? 1
          : 2;
    accentPenalty = entityMatch.span.accentSensitive ? 0 : 1;
  }

  if (document.notes) {
    const notesMatch = matchIndexedText(
      "notes",
      document.notes,
      caseFoldedQuery,
      accentFoldedQuery,
    );
    if (notesMatch) {
      matches.push(notesMatch.span);
      if (rankClass === null) {
        rankClass = 3;
        accentPenalty = notesMatch.span.accentSensitive ? 0 : 1;
      }
    }
  }

  if (rankClass === null) {
    return null;
  }

  return {
    finding: document.finding,
    matches,
    rankClass,
    accentPenalty,
  };
}

export function createFindingsService(
  repository: FindingsRepository,
): FindingsService {
  const documents: SearchDocument[] = repository.list().map((finding) => ({
    finding,
    entity: indexText(finding.entity),
    notes: finding.notes === null ? null : indexText(finding.notes),
  }));

  return {
    search(params: SearchParams = {}): SearchResponse {
      const limit = parseLimit(params.limit);
      const offset = parseOffset(params.offset);
      const typeFilter =
        params.type === undefined ? undefined : params.type.trim().toLowerCase();
      const caseFilter =
        params.caseId === undefined
          ? undefined
          : params.caseId.trim().toUpperCase();

      if (typeFilter !== undefined && typeFilter.length === 0) {
        throw new InvalidSearchParamsError("type must not be empty");
      }
      if (caseFilter !== undefined && caseFilter.length === 0) {
        throw new InvalidSearchParamsError("caseId must not be empty");
      }

      const filtered = documents.filter(({ finding }) => {
        if (typeFilter !== undefined && finding.type !== typeFilter) {
          return false;
        }
        if (
          caseFilter !== undefined &&
          !finding.caseIds.includes(caseFilter)
        ) {
          return false;
        }
        return true;
      });

      const query = normalizeQuery(params.q ?? "");
      let hits: ScoredHit[];

      if (query.caseFolded.length === 0) {
        hits = filtered.map(({ finding }) => ({
          finding,
          matches: [],
          rankClass: 3,
          accentPenalty: 0,
        }));
        hits.sort(compareHits);
      } else {
        hits = [];
        for (const document of filtered) {
          const scored = scoreDocument(
            document,
            query.caseFolded,
            query.accentFolded,
          );
          if (scored) {
            hits.push(scored);
          }
        }
        hits.sort(compareHits);
      }

      const total = hits.length;
      const page = hits.slice(offset, offset + limit).map(({ finding, matches }) => ({
        finding,
        matches,
      }));

      return { total, limit, offset, hits: page };
    },

    getById(id: string) {
      return repository.getById(id);
    },

    listCases() {
      return repository.listCases();
    },
  };
}
