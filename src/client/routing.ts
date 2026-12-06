export type SearchRoute = {
  name: "search";
  q: string;
  type: string;
  offset: number;
};

export type Route = SearchRoute | { name: "detail"; id: string };

export type SearchHashParams = {
  q?: string;
  type?: string;
  offset?: number;
};

function emptySearch(): SearchRoute {
  return { name: "search", q: "", type: "", offset: 0 };
}

function parseOffset(raw: string | null): number {
  if (raw === null || raw === "") {
    return 0;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

export function parseHash(hash: string): Route {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  const queryIndex = raw.indexOf("?");
  const pathPart = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
  const queryPart = queryIndex >= 0 ? raw.slice(queryIndex + 1) : "";
  const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;

  const detailMatch = /^\/f\/(.+)$/.exec(path);
  if (detailMatch?.[1]) {
    try {
      return { name: "detail", id: decodeURIComponent(detailMatch[1]) };
    } catch {
      return emptySearch();
    }
  }

  const params = new URLSearchParams(queryPart);
  return {
    name: "search",
    q: params.get("q") ?? "",
    type: params.get("type") ?? "",
    offset: parseOffset(params.get("offset")),
  };
}

export function searchHash(params: SearchHashParams = {}): string {
  const q = params.q ?? "";
  const type = params.type ?? "";
  const offset = params.offset ?? 0;
  const search = new URLSearchParams();
  if (q !== "") {
    search.set("q", q);
  }
  if (type !== "") {
    search.set("type", type);
  }
  if (offset > 0) {
    search.set("offset", String(offset));
  }
  const query = search.toString();
  return query === "" ? "#/" : `#/?${query}`;
}

export function detailHash(id: string): string {
  return `#/f/${encodeURIComponent(id)}`;
}

export function readRoute(): Route {
  return parseHash(window.location.hash || "#/");
}
