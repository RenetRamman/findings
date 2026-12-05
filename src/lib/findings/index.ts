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
  FINDING_TYPES,
  type CaseSummary,
  type Finding,
  type FindingType,
  type FindingWarning,
  type FindingWarningCode,
  type FindingsDatasetMeta,
  type RawFinding,
} from "./types.js";
