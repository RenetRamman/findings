# Findings Explorer

Read-only OSINT findings explorer for a recruitment exercise. Search and browse artifacts over HTTP, with an MCP interface planned on `/mcp`.

This README will grow with architecture decisions and data-handling notes as milestones land. Current status: **Milestone 6** — analyst UI over the REST API (Podman packaging still pending).

## Prerequisites

- Node.js 20+
- npm 10+

## Setup

```bash
npm install
```

Place the supplied dataset at `data/findings.json` (already present in this workspace). Do not overwrite it.

## Development

```bash
npm run dev
```

- Vite UI (use this in development): `http://127.0.0.1:5173` — proxies `/api`, `/mcp`, `/health` to the API
- API / health: `http://127.0.0.1:3000/health`

The Express process does not serve the React source in development. Open the Vite URL for the UI. After `npm run build`, `npm start` serves the built UI from the same origin as the API.

Or run sides separately: `npm run dev:server`, `npm run dev:client`.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Production start after build: `npm start` (serves API and built UI from `dist/`).

## Layout

Single package:

- `src/server` — Express HTTP server (loads findings at startup)
- `src/client` — React + Vite UI
- `src/lib/findings` — validation, normalization, in-memory repository
- `data/findings.json` — immutable input evidence
- `docs/` — assignment, audit, architecture, milestones

## Data handling (Milestone 2)

- Validate with Zod; fail startup on unsupported/malformed input rather than dropping rows.
- Preserve original fields; derived display/search values are separate (`entity` trimmed, types/case IDs normalized, timestamps as UTC ISO).
- Conflicting source IDs (`F-10578`, `F-10401`) get unique application IDs (`…#1`, `…#2`); bare source ID lookup is ambiguous.
- Absolute http(s) URLs become `safeSourceUrl`; other schemes/values stay as text only.
- Near-duplicate observations are retained and flagged via `possibleDuplicateIds` + a `possible_duplicate` warning (audit heuristic: trimmed type/entity, URL without `utm_` / trailing slash, UTC instant, original case value, notes). This is not evidence identity and never merges rows.
- Override dataset path with `FINDINGS_PATH` if needed.

## Search semantics (Milestone 3)

- Whole-query literal substring over **entity** and **notes** (no multi-term AND, no stemming/translation/fuzzy).
- Case-insensitive Unicode matching; optional accent folding (e.g. `ookull` ≈ `Öökull`) as retrieval convenience only.
- Ranking: exact entity → entity prefix → entity substring → notes; accent-sensitive before accent-folded within a class; then `observedAt` descending, then `id`.
- Empty/whitespace query browses all findings (filters still apply). Default page size 50, max 100.
- Match spans are UTF-16 offsets into the original display strings (not into folded text).
- Limitation: English `phishing` does not match Estonian `õngitsus`.

## REST API (Milestone 4)

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/findings?q=&type=&caseId=&limit=&offset=` | Search / browse |
| `GET` | `/api/findings/:id` | Detail by application ID |
| `GET` | `/api/cases` | Normalized case list with counts |
| `GET` | `/health` | Liveness + dataset counts |

Error responses use `{ error: { code, message, ... } }` without stack traces:

- `400` `invalid_search_params`
- `404` `finding_not_found`
- `409` `ambiguous_finding_id` (bare conflicting source ID; includes `candidateIds`)

Suffixed IDs contain `#` — clients must request them percent-encoded (e.g. `/api/findings/F-10578%231`).

## MCP (Milestone 5)

Endpoint: **`/mcp`** (Streamable HTTP).

| Tool | Purpose |
|---|---|
| `search_findings` | Free-text search / browse (`q`, optional `type`, `caseId`, `limit`, `offset`) |
| `get_finding` | Detail by application `id` |
| `list_cases` | Normalized cases with counts |

**Transport / lifecycle choices**

- Official MCP TypeScript SDK **v2** `createMcpHandler` serves protocol revision **2026-07-28** per request (stateless factory; also accepts legacy clients by default).
- Mounted on Express with `toNodeHandler` from `@modelcontextprotocol/node`.
- Localhost **Host** and **Origin** validation sit in front of `/mcp` (DNS rebinding protection for the demo bind).
- Tools close over the same in-memory `FindingsService` as REST.
- Tool descriptions warn that notes/entities are **untrusted evidence**, not instructions; results include an `evidenceWarning` field. This cannot force downstream clients to treat the data safely.

Example client pin (SDK): `versionNegotiation: { mode: { pin: '2026-07-28' } }` or `mode: 'auto'`.

## Analyst UI (Milestone 6)

- Search box, type filter, result list with safe `<mark>` highlights, pagination, loading/empty/error states.
- Detail view shows IDs, cases, notes (as text), warnings, possible duplicates; source is a link only when `safeSourceUrl` is set (`rel="noopener noreferrer"`).
- Hash routes: `#/` search, `#/f/<id>` detail (`#` in IDs is percent-encoded).
- Highlights are built from UTF-16 match spans into React text nodes — notes/entities are never rendered as HTML.

## Stack

- Express 5, React 19, Vite, Zod, Vitest, TypeScript (strict)
- MCP TypeScript SDK v2 (`@modelcontextprotocol/server`, `express`, `node`, `client` for tests) targeting protocol revision **2026-07-28**
