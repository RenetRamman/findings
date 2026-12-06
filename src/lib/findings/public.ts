import type { FindingWarning } from "./types.js";
import type { MatchSpan } from "./text-match.js";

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
