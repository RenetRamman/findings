import type {
  Finding,
  FindingWarning,
  MatchSpan,
  SearchHit,
  SearchResponse,
} from "../lib/findings/index.js";

/** Public finding payload (omits internal raw record blob). */
export type PublicFinding = {
  id: string;
  originalId: string;
  entity: string;
  originalEntity: string;
  type: string;
  originalType: string;
  inferredType: string | null;
  caseIds: string[];
  sourceUrl: string;
  safeSourceUrl: string | null;
  observedAt: string;
  originalObservedAt: string | number;
  notes: string | null;
  possibleDuplicateIds: string[];
  warnings: FindingWarning[];
};

export type PublicSearchHit = {
  finding: PublicFinding;
  matches: MatchSpan[];
};

export type PublicSearchResponse = {
  total: number;
  limit: number;
  offset: number;
  results: PublicSearchHit[];
};

export function toPublicFinding(finding: Finding): PublicFinding {
  return {
    id: finding.id,
    originalId: finding.originalId,
    entity: finding.entity,
    originalEntity: finding.originalEntity,
    type: finding.type,
    originalType: finding.originalType,
    inferredType: finding.inferredType,
    caseIds: finding.caseIds,
    sourceUrl: finding.sourceUrl,
    safeSourceUrl: finding.safeSourceUrl,
    observedAt: finding.observedAt,
    originalObservedAt: finding.originalObservedAt,
    notes: finding.notes,
    possibleDuplicateIds: finding.possibleDuplicateIds,
    warnings: finding.warnings,
  };
}

export function toPublicSearchHit(hit: SearchHit): PublicSearchHit {
  return {
    finding: toPublicFinding(hit.finding),
    matches: hit.matches,
  };
}

export function toPublicSearchResponse(
  response: SearchResponse,
): PublicSearchResponse {
  return {
    total: response.total,
    limit: response.limit,
    offset: response.offset,
    results: response.hits.map(toPublicSearchHit),
  };
}
