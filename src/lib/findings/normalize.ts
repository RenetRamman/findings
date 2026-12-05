import {
  FINDING_TYPES,
  type Finding,
  type FindingType,
  type FindingWarning,
  type RawFinding,
} from "./types.js";

const TYPE_SYNONYMS: Record<string, FindingType> = {
  alias: "alias",
  domain: "domain",
  email: "email",
  handle: "handle",
  ip: "ip",
  ipv4: "ip",
  url: "url",
  wallet: "wallet",
};

const FINDING_TYPE_SET = new Set<string>(FINDING_TYPES);

export function normalizeDeclaredType(originalType: string): {
  type: FindingType | string;
  warnings: FindingWarning[];
} {
  const trimmedLower = originalType.trim().toLowerCase();
  const type = TYPE_SYNONYMS[trimmedLower] ?? trimmedLower;
  const warnings: FindingWarning[] = [];

  if (type !== originalType) {
    warnings.push({
      code: "type_label_normalized",
      message: `Declared type ${JSON.stringify(originalType)} normalized to ${JSON.stringify(type)}.`,
    });
  }

  return { type, warnings };
}

/**
 * Infer a type only from strong entity shapes.
 * Handle vs alias is intentionally not inferred.
 */
export function inferTypeFromEntity(entity: string): FindingType | null {
  const value = entity.trim();
  if (value.length === 0) {
    return null;
  }
  if (/^0x[0-9a-fA-F]{40}$/.test(value)) {
    return "wallet";
  }
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return "ip";
  }
  // Require a local part, @, and a dotted domain — not merely any "@".
  if (
    /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value)
  ) {
    return "email";
  }
  if (/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(value)) {
    return "domain";
  }
  return null;
}

export function normalizeCaseIds(
  caseId: RawFinding["caseId"],
): { caseIds: string[]; warnings: FindingWarning[] } {
  const warnings: FindingWarning[] = [];

  if (caseId === null) {
    warnings.push({
      code: "unassigned_case",
      message: "Finding has no case assignment.",
    });
    return { caseIds: [], warnings };
  }

  const values = Array.isArray(caseId) ? caseId : [caseId];
  const caseIds = values
    .map((value) => value.trim().toUpperCase())
    .filter((value) => value.length > 0);

  if (caseIds.length === 0) {
    warnings.push({
      code: "unassigned_case",
      message: "Finding has no case assignment.",
    });
  }

  return { caseIds, warnings };
}

/** ISO-8601 instant with explicit timezone (Z or ±HH:MM / ±HHMM). */
const OBSERVED_AT_STRING =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?)(Z|[+-]\d{2}:?\d{2})$/;

export function normalizeObservedAt(
  observedAt: string | number,
): string {
  if (typeof observedAt === "number") {
    if (!Number.isFinite(observedAt)) {
      throw new Error(
        `Unsupported observedAt value: ${JSON.stringify(observedAt)}`,
      );
    }
    const date = new Date(observedAt);
    if (Number.isNaN(date.getTime())) {
      throw new Error(
        `Unsupported observedAt value: ${JSON.stringify(observedAt)}`,
      );
    }
    return date.toISOString();
  }

  const match = OBSERVED_AT_STRING.exec(observedAt);
  if (!match) {
    throw new Error(
      `Unsupported observedAt value: ${JSON.stringify(observedAt)}`,
    );
  }

  const date = new Date(observedAt);
  if (Number.isNaN(date.getTime())) {
    throw new Error(
      `Unsupported observedAt value: ${JSON.stringify(observedAt)}`,
    );
  }

  return date.toISOString();
}

export function toSafeSourceUrl(sourceUrl: string): string | null {
  try {
    const url = new URL(sourceUrl);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeFinding(
  raw: RawFinding,
  applicationId: string,
): Finding {
  const warnings: FindingWarning[] = [];
  const entity = raw.entity.trim();
  const { type, warnings: typeWarnings } = normalizeDeclaredType(raw.type);
  warnings.push(...typeWarnings);

  const inferredType = inferTypeFromEntity(entity);
  if (
    inferredType !== null &&
    FINDING_TYPE_SET.has(type) &&
    inferredType !== type
  ) {
    warnings.push({
      code: "declared_type_entity_mismatch",
      message: `Declared type ${JSON.stringify(type)} does not match inferred entity shape ${JSON.stringify(inferredType)}.`,
    });
  }

  const { caseIds, warnings: caseWarnings } = normalizeCaseIds(raw.caseId);
  warnings.push(...caseWarnings);

  const safeSourceUrl = toSafeSourceUrl(raw.sourceUrl);
  if (safeSourceUrl === null) {
    warnings.push({
      code: "unsafe_source_url",
      message: "Source URL is not an absolute http(s) link.",
    });
  }

  const notes =
    raw.notes === undefined || raw.notes === null ? null : raw.notes;

  return {
    id: applicationId,
    originalId: raw.id,
    entity,
    originalEntity: raw.entity,
    type,
    originalType: raw.type,
    inferredType,
    caseIds,
    sourceUrl: raw.sourceUrl,
    safeSourceUrl,
    observedAt: normalizeObservedAt(raw.observedAt),
    originalObservedAt: raw.observedAt,
    notes,
    possibleDuplicateIds: [],
    warnings,
    original: structuredClone(raw),
  };
}
