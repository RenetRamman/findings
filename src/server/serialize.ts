import type {
  Finding,
  SearchHit,
  SearchResponse,
} from "../lib/findings/index.js";
import type {
  PublicFinding,
  PublicSearchHit,
  PublicSearchResponse,
} from "../lib/findings/public.js";

export type {
  PublicFinding,
  PublicSearchHit,
  PublicSearchResponse,
} from "../lib/findings/public.js";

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
