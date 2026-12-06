export {
  AmbiguousFindingIdError,
  FindingNotFoundError,
  FindingsLoadError,
} from "./errors.js";
export {
  duplicateComparisonKey,
  withDuplicateIndicators,
} from "./duplicates.js";
export {
  buildFindingsRepositoryFromData,
  createFindingsRepository,
  type FindingsRepository,
} from "./repository.js";
export {
  createFindingsService,
  DEFAULT_SEARCH_LIMIT,
  InvalidSearchParamsError,
  MAX_SEARCH_LIMIT,
  type FindingsService,
  type SearchHit,
  type SearchParams,
  type SearchResponse,
} from "./search.js";
export type { MatchField, MatchSpan } from "./text-match.js";
export type {
  PublicFinding,
  PublicSearchHit,
  PublicSearchResponse,
} from "./public.js";
export {
  FINDING_TYPES,
  type CaseSummary,
  type Finding,
  type FindingType,
  type FindingWarning,
  type FindingWarningCode,
  type FindingsDatasetMeta,
  type RawFinding,
} from "./types.js";
