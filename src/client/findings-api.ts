import type {
  PublicFinding,
  PublicSearchResponse,
} from "../lib/findings/public.js";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    candidateIds?: string[];
    findingId?: string;
    sourceId?: string;
  };
};

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error.message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export type SearchQuery = {
  q?: string;
  type?: string;
  caseId?: string;
  limit?: number;
  offset?: number;
};

async function parseJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new Error(`Invalid JSON response (${response.status})`);
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }
  const error = (value as { error: unknown }).error;
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error &&
    typeof (error as { code: unknown }).code === "string" &&
    typeof (error as { message: unknown }).message === "string"
  );
}

export async function searchFindings(
  query: SearchQuery,
  signal?: AbortSignal,
): Promise<PublicSearchResponse> {
  const params = new URLSearchParams();
  if (query.q !== undefined && query.q !== "") {
    params.set("q", query.q);
  }
  if (query.type) {
    params.set("type", query.type);
  }
  if (query.caseId) {
    params.set("caseId", query.caseId);
  }
  if (query.limit !== undefined) {
    params.set("limit", String(query.limit));
  }
  if (query.offset !== undefined) {
    params.set("offset", String(query.offset));
  }

  const response = await fetch(`/api/findings?${params.toString()}`, {
    signal,
  });
  const body = await parseJson(response);
  if (!response.ok) {
    if (isApiErrorBody(body)) {
      throw new ApiError(response.status, body);
    }
    throw new Error(`Search failed (${response.status})`);
  }
  return body as PublicSearchResponse;
}

export async function getFinding(
  id: string,
  signal?: AbortSignal,
): Promise<PublicFinding> {
  const response = await fetch(`/api/findings/${encodeURIComponent(id)}`, {
    signal,
  });
  const body = await parseJson(response);
  if (!response.ok) {
    if (isApiErrorBody(body)) {
      throw new ApiError(response.status, body);
    }
    throw new Error(`Lookup failed (${response.status})`);
  }
  return (body as { finding: PublicFinding }).finding;
}
