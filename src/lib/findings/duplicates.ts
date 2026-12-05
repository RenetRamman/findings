import type { Finding } from "./types.js";

/**
 * Build the dataset audit's duplicate comparison key.
 *
 * This is a retrieval/heuristic signal, not evidence identity. Records that
 * share a key are flagged but never merged.
 */
export function duplicateComparisonKey(finding: Finding): string {
  const raw = finding.original;
  const notes =
    raw.notes === undefined || raw.notes === null ? null : raw.notes;

  return JSON.stringify([
    // Original case value (string | array | null), not the normalized list.
    JSON.stringify(raw.caseId),
    raw.type.trim().toLowerCase(),
    raw.entity.trim().toLowerCase(),
    normalizeUrlForDuplicateKey(raw.sourceUrl),
    finding.observedAt,
    notes,
  ]);
}

export function normalizeUrlForDuplicateKey(sourceUrl: string): string {
  try {
    const url = new URL(sourceUrl);
    let pathname = url.pathname;
    if (pathname.length > 1 && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }

    const kept = [...url.searchParams.entries()]
      .filter(([key]) => !key.toLowerCase().startsWith("utm_"))
      .sort(([a], [b]) => a.localeCompare(b));
    const query = new URLSearchParams(kept).toString();

    return `${url.protocol}//${url.host}${pathname}${query ? `?${query}` : ""}`;
  } catch {
    return sourceUrl.trim();
  }
}

/** Attach possible-duplicate IDs and warnings; preserve every record. */
export function withDuplicateIndicators(
  findings: readonly Finding[],
): Finding[] {
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const key = duplicateComparisonKey(finding);
    const group = groups.get(key) ?? [];
    group.push(finding);
    groups.set(key, group);
  }

  return findings.map((finding) => {
    const group = groups.get(duplicateComparisonKey(finding)) ?? [finding];
    if (group.length < 2) {
      return {
        ...finding,
        possibleDuplicateIds: [],
      };
    }

    const possibleDuplicateIds = group
      .filter((other) => other.id !== finding.id)
      .map((other) => other.id)
      .sort((a, b) => a.localeCompare(b));

    return {
      ...finding,
      possibleDuplicateIds,
      warnings: [
        ...finding.warnings,
        {
          code: "possible_duplicate",
          message: `Possible duplicate of ${possibleDuplicateIds.join(", ")} (heuristic match; records were not merged).`,
        },
      ],
    };
  });
}
