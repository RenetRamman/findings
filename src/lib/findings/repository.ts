import {
  AmbiguousFindingIdError,
  FindingNotFoundError,
  FindingsLoadError,
} from "./errors.js";
import { withDuplicateIndicators } from "./duplicates.js";
import { assignApplicationIds, conflictingSourceIds } from "./ids.js";
import { normalizeFinding } from "./normalize.js";
import { parseFindingsFile, toRawFinding } from "./schema.js";
import type {
  CaseSummary,
  Finding,
  FindingsDatasetMeta,
} from "./types.js";

export type FindingsRepository = {
  readonly meta: FindingsDatasetMeta;
  readonly size: number;
  list(): readonly Finding[];
  getById(id: string): Finding;
  listCases(): readonly CaseSummary[];
  getByOriginalId(originalId: string): readonly Finding[];
};

export function createFindingsRepository(
  findings: Finding[],
  meta: FindingsDatasetMeta = {},
  ambiguousSourceIds: ReadonlySet<string> = new Set(),
): FindingsRepository {
  const byId = new Map<string, Finding>();
  for (const finding of findings) {
    if (byId.has(finding.id)) {
      throw new FindingsLoadError(
        `Duplicate application ID after normalization: ${finding.id}`,
      );
    }
    byId.set(finding.id, finding);
  }

  const byOriginalId = new Map<string, Finding[]>();
  for (const finding of findings) {
    const group = byOriginalId.get(finding.originalId) ?? [];
    group.push(finding);
    byOriginalId.set(finding.originalId, group);
  }

  const caseCounts = new Map<string, number>();
  for (const finding of findings) {
    for (const caseId of finding.caseIds) {
      caseCounts.set(caseId, (caseCounts.get(caseId) ?? 0) + 1);
    }
  }

  const cases: CaseSummary[] = [...caseCounts.entries()]
    .map(([caseId, findingCount]) => ({ caseId, findingCount }))
    .sort((a, b) => a.caseId.localeCompare(b.caseId));

  return {
    meta,
    size: findings.length,
    list() {
      return findings;
    },
    getById(id: string) {
      const direct = byId.get(id);
      if (direct) {
        return direct;
      }

      if (ambiguousSourceIds.has(id)) {
        const candidates = (byOriginalId.get(id) ?? []).map((f) => f.id);
        throw new AmbiguousFindingIdError(id, candidates);
      }

      throw new FindingNotFoundError(id);
    },
    listCases() {
      return cases;
    },
    getByOriginalId(originalId: string) {
      return byOriginalId.get(originalId) ?? [];
    },
  };
}

export function buildFindingsRepositoryFromData(
  data: unknown,
): FindingsRepository {
  let parsed;
  try {
    parsed = parseFindingsFile(data);
  } catch (error) {
    throw new FindingsLoadError("findings.json failed schema validation", {
      cause: error,
    });
  }

  const rawFindings = parsed.findings.map(toRawFinding);
  const sourceIds = rawFindings.map((finding) => finding.id);
  const ambiguous = conflictingSourceIds(sourceIds);
  const applicationIds = assignApplicationIds(sourceIds);

  const normalized = rawFindings.map((raw, index) => {
    const applicationId = applicationIds[index];
    if (applicationId === undefined) {
      throw new FindingsLoadError("Internal ID assignment length mismatch");
    }
    try {
      return normalizeFinding(raw, applicationId);
    } catch (error) {
      throw new FindingsLoadError(
        `Failed to normalize finding ${raw.id}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  });

  const findings = withDuplicateIndicators(normalized);

  const meta: FindingsDatasetMeta = {
    description: parsed._meta?.description,
    generatedWithSeed: parsed._meta?.generatedWithSeed,
    count: parsed._meta?.count,
  };

  return createFindingsRepository(findings, meta, ambiguous);
}
