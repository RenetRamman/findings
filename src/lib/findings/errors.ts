export class FindingNotFoundError extends Error {
  readonly code = "finding_not_found" as const;

  constructor(readonly findingId: string) {
    super(`Finding not found: ${findingId}`);
    this.name = "FindingNotFoundError";
  }
}

export class AmbiguousFindingIdError extends Error {
  readonly code = "ambiguous_finding_id" as const;

  constructor(
    readonly sourceId: string,
    readonly candidateIds: readonly string[],
  ) {
    super(
      `Source ID ${sourceId} is ambiguous; use one of: ${candidateIds.join(", ")}`,
    );
    this.name = "AmbiguousFindingIdError";
  }
}

export class FindingsLoadError extends Error {
  readonly code = "findings_load_error" as const;

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "FindingsLoadError";
  }
}
