/** Canonical finding type labels after synonym/format normalization. */
export const FINDING_TYPES = [
  "alias",
  "domain",
  "email",
  "handle",
  "ip",
  "url",
  "wallet",
] as const;

export type FindingType = (typeof FINDING_TYPES)[number];

export type FindingWarningCode =
  | "type_label_normalized"
  | "declared_type_entity_mismatch"
  | "unsafe_source_url"
  | "unassigned_case"
  | "possible_duplicate";

export type FindingWarning = {
  code: FindingWarningCode;
  message: string;
};

/** Raw finding fields as accepted from findings.json (supported irregularities included). */
export type RawFinding = {
  id: string;
  entity: string;
  type: string;
  sourceUrl: string;
  caseId: string | string[] | null;
  observedAt: string | number;
  notes?: string | null;
};

export type Finding = {
  /** Unique application ID (may be suffixed when source IDs conflict). */
  id: string;
  /** Source ID from the JSON record. */
  originalId: string;
  /** Trimmed entity for display and search. */
  entity: string;
  /** Entity string exactly as in the source record. */
  originalEntity: string;
  /** Normalized declared type label. */
  type: FindingType | string;
  /** Type string exactly as in the source record. */
  originalType: string;
  /**
   * Strongly inferred type from entity shape, when detectable.
   * Not used to overwrite `type`; only for warnings / display.
   */
  inferredType: FindingType | null;
  /** Normalized case IDs (trimmed, uppercased). Empty if unassigned. */
  caseIds: string[];
  /** Source URL exactly as in the source record. */
  sourceUrl: string;
  /** Absolute http(s) URL suitable for linking, otherwise null. */
  safeSourceUrl: string | null;
  /** Observation instant as UTC ISO-8601. */
  observedAt: string;
  /** Timestamp exactly as in the source record. */
  originalObservedAt: string | number;
  /** Notes, or null when missing/null in source. */
  notes: string | null;
  /**
   * Application IDs of other retained findings that match the duplicate
   * heuristic. Empty when none. Never used to drop or merge records.
   */
  possibleDuplicateIds: string[];
  warnings: FindingWarning[];
  /** Immutable copy of the accepted raw record. */
  original: RawFinding;
};

export type CaseSummary = {
  caseId: string;
  findingCount: number;
};

export type FindingsDatasetMeta = {
  description?: string;
  generatedWithSeed?: number;
  count?: number;
};
