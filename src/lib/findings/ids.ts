/**
 * Assign unique application IDs.
 *
 * Unique source IDs are kept as-is. When a source ID appears more than once,
 * every occurrence gets a deterministic `#n` suffix (occurrence order in the
 * file). Suffixes that collide with another source ID are skipped.
 *
 * Limitation: occurrence-based suffixes are stable only for a given file order.
 */
export function assignApplicationIds(sourceIds: readonly string[]): string[] {
  const totalById = new Map<string, number>();
  for (const id of sourceIds) {
    totalById.set(id, (totalById.get(id) ?? 0) + 1);
  }

  const sourceIdSet = new Set(sourceIds);
  const used = new Set<string>();
  const occurrence = new Map<string, number>();
  const applicationIds: string[] = [];

  for (const sourceId of sourceIds) {
    const total = totalById.get(sourceId) ?? 0;
    if (total === 1) {
      if (used.has(sourceId)) {
        throw new Error(`Application ID collision for ${sourceId}`);
      }
      used.add(sourceId);
      applicationIds.push(sourceId);
      continue;
    }

    let n = (occurrence.get(sourceId) ?? 0) + 1;
    let candidate = `${sourceId}#${n}`;
    while (sourceIdSet.has(candidate) || used.has(candidate)) {
      n += 1;
      candidate = `${sourceId}#${n}`;
    }
    occurrence.set(sourceId, n);
    used.add(candidate);
    applicationIds.push(candidate);
  }

  return applicationIds;
}

export function conflictingSourceIds(
  sourceIds: readonly string[],
): Set<string> {
  const counts = new Map<string, number>();
  for (const id of sourceIds) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return new Set(
    [...counts.entries()]
      .filter(([, count]) => count > 1)
      .map(([id]) => id),
  );
}
