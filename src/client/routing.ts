export type Route =
  | { name: "search" }
  | { name: "detail"; id: string };

export function parseHash(hash: string): Route {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  const detailMatch = /^\/f\/(.+)$/.exec(path);
  if (detailMatch?.[1]) {
    try {
      return { name: "detail", id: decodeURIComponent(detailMatch[1]) };
    } catch {
      return { name: "search" };
    }
  }
  return { name: "search" };
}

export function searchHash(): string {
  return "#/";
}

export function detailHash(id: string): string {
  return `#/f/${encodeURIComponent(id)}`;
}

export function readRoute(): Route {
  return parseHash(window.location.hash || "#/");
}
