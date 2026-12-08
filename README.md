# Findings Explorer

Read-only OSINT findings explorer for a recruitment exercise: search and browse artifacts in a small web UI, over a REST API, and through an MCP interface on `/mcp` (protocol revision **2026-07-28**).

Status: **complete** against [docs/assignment.md](docs/assignment.md). Planning notes live under `docs/`; this README describes what was actually built.

## Prerequisites

- Node.js **20+** and npm **10+**
- **Podman** (required deployment path for the assignment)

## Setup

```bash
npm install
```

Dataset path: `data/findings.json` (1,032 fictional records; `_meta.description` says so). Do not overwrite or “clean” the file. It is intentional assignment input and fine to keep in a public repository for this exercise.

## Development

```bash
npm run dev
```

| Surface | URL |
|---|---|
| Vite UI (use this in development) | http://127.0.0.1:5173 |
| API / MCP / health (Express) | http://127.0.0.1:3000 |

Vite proxies `/api/`, `/mcp`, and `/health` to the API. Open the Vite URL for the UI during development.

Separate processes: `npm run dev:server`, `npm run dev:client`.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

After a build, production-style local start:

```bash
npm start
```

Defaults: `HOST=127.0.0.1`, `PORT=3000`, `FINDINGS_PATH=data/findings.json`. Override with environment variables as needed. `npm start` serves the built UI from `dist/client` on the same origin as the API.

## Podman

One multi-stage image serves the **UI**, **REST API**, and **MCP** on port **3000**. The dataset is baked in at `/app/data/findings.json`. The process runs as a non-root user with `HOST=0.0.0.0`.

```bash
podman build -t findings -f Containerfile .
podman run --rm -p 3000:3000 --name findings findings
```

Stop with `Ctrl+C` in that terminal, or `podman stop findings` from another.

Then:

- UI: http://127.0.0.1:3000
- Health: http://127.0.0.1:3000/health
- Search: http://127.0.0.1:3000/api/findings?q=ookull&limit=5
- MCP: http://127.0.0.1:3000/mcp — use `127.0.0.1` / `localhost` so the demo Host/Origin guards accept the request

Optional alternate dataset:

```bash
podman run --rm -p 3000:3000 \
  -e FINDINGS_PATH=/data/findings.json \
  -v "$PWD/data/findings.json:/data/findings.json:ro" \
  findings
```

Verified on Podman **5/6.x**: image build, `/health` (1032 findings / 40 cases), search API, built UI HTML, MCP initialize + tool list + `search_findings` on revision `2026-07-28`.

## Architecture decisions

```text
JSON -> Zod validation -> normalization -> in-memory repository
                                              |
                                       FindingsService
                                        /            \
                                   REST API      MCP tools
                                      |
                                   React UI
```

| Decision | Choice | Why |
|---|---|---|
| Runtime data store | In-memory repository loaded once at startup | ~280 KiB / 1,032 rows; linear scan is simple, deterministic, and fast enough; no DB or write path required |
| Search | Shared `FindingsService` for REST and MCP | One ranking/filter/pagination contract; avoids UI vs MCP drift |
| HTTP | Express 5 | Straightforward static + REST + MCP mount; official MCP Node/Express adapters |
| UI | React 19 + Vite | Small SPA; hash routing; Vite proxy in development |
| Validation | Zod at the data boundary | Fail startup on unsupported shapes rather than silently dropping evidence |
| Production packaging | Single multi-stage `Containerfile` | Assignment requires Podman; one port for UI + API + MCP |
| Auth / persistence / AI | Out of scope | Not requested; demo binds locally and is read-only |

Layout:

- `src/server` — Express entry, REST, MCP adapter, serialization
- `src/client` — analyst UI
- `src/lib/findings` — schema, normalize, repository, search, public types
- `data/findings.json` — immutable input
- `Containerfile` / `.dockerignore` — production image
- `docs/` — assignment text, dataset audit, architecture notes, milestones

## Data handling (assumptions and compromises)

The JSON is messy on purpose. Observed issues and chosen behavior (see also [docs/data-analysis.md](docs/data-analysis.md)):

| Issue | Behavior |
|---|---|
| Conflicting source IDs (`F-10578`, `F-10401`) | Every conflicting occurrence gets a deterministic application ID (`…#1`, `…#2`); `originalId` preserved; bare ID lookup returns `409 ambiguous_finding_id` with `candidateIds` |
| Missing / null notes | Nullable; searchable only when present |
| Entity whitespace | Trimmed for display/search; original retained |
| Messy types (` Domain `, `ipv4`, `url`, …) | Normalized label + `originalType`; discrepancies flagged; no silent “correct” reclassification of entity shape |
| Case strings / arrays / null | Normalized to `caseIds[]`; null → unassigned; multi-case counted per case |
| Timestamps (UTC string, offset string, ms integer) | Normalized to UTC ISO for sorting/display; original retained; unsupported formats fail validation |
| Non-http(s) / empty sources | Kept as text; only absolute `http:`/`https:` become clickable `safeSourceUrl` |
| Near-duplicates (incl. F-20000–F-20029) | All rows kept; `possibleDuplicateIds` + warning from a documented heuristic — **not** merge, **not** evidence identity |
| Markup / prompt-injection-like notes | Rendered as text only; MCP results carry an `evidenceWarning` |

Stability caveat: application ID suffixes for conflicts are occurrence-based for this file; reordering the JSON could change suffixes. Documented limitation, acceptable for a fixed dataset.

## Search semantics

- Fields: **entity** and **notes** (whole-query literal substring after trim).
- No multi-term AND, stemming, translation, or fuzzy matching.
- Case-insensitive Unicode; optional **accent folding** (e.g. `ookull` ≈ `Öökull`) as retrieval convenience only — not identity.
- Ranking: exact entity → entity prefix → entity substring → notes; accent-sensitive before accent-folded within a class; then `observedAt` descending, then `id`.
- Empty query browses all findings (filters still apply). Default limit **50**, max **100**.
- Match spans are UTF-16 offsets into **original** display strings for safe UI highlights.
- **Limitation:** English `phishing` does not match Estonian `õngitsus` (no cross-language lexicon).

## REST API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/findings?q=&type=&caseId=&limit=&offset=` | Search / browse |
| `GET` | `/api/findings/:id` | Detail by application ID |
| `GET` | `/api/cases` | Normalized cases with counts |
| `GET` | `/health` | Liveness + counts |

Errors: `{ error: { code, message, ... } }` without stack traces — `400 invalid_search_params`, `404 finding_not_found`, `409 ambiguous_finding_id`.

IDs with `#` must be percent-encoded (e.g. `/api/findings/F-10578%231`).

## MCP

Endpoint: **`/mcp`** (Streamable HTTP), revision **2026-07-28**.

| Tool | Purpose |
|---|---|
| `search_findings` | Free-text search (`q`, optional `type`, `caseId`, `limit`, `offset`) |
| `get_finding` | Detail by application `id` |
| `list_cases` | Normalized cases with counts |

Implementation notes:

- Official MCP TypeScript SDK v2 `createMcpHandler` + `toNodeHandler` on Express.
- Same `FindingsService` as REST.
- Localhost Host/Origin validation in front of `/mcp` (DNS-rebinding protection for the demo).
- Notes/entities are **untrusted evidence**, not instructions; structured results include `evidenceWarning`. That cannot force downstream clients to behave safely.

SDK client example (verified against a running server):

```js
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";

const transport = new StreamableHTTPClientTransport(
  new URL("http://127.0.0.1:3000/mcp"),
);
const client = new Client(
  { name: "example", version: "0.1.0" },
  { versionNegotiation: { mode: { pin: "2026-07-28" } } },
);
await client.connect(transport);
console.log(await client.listTools());
console.log(
  await client.callTool({
    name: "search_findings",
    arguments: { q: "Öökull", limit: 5 },
  }),
);
await client.close();
```

## Analyst UI

- Search box, type filter, highlighted results, pagination, loading / empty / error states.
- Detail view: IDs, cases, notes (text), warnings, possible duplicates; source link only when `safeSourceUrl` is set (`rel="noopener noreferrer"`).
- Hash routes keep search state: `#/?q=&type=&offset=`; detail `#/f/<id>` (encode `#` in IDs). Back/header restore the last search hash.
- Highlights use match spans → React text + `<mark>`; never `dangerouslySetInnerHTML`.

## Assignment checklist

| Requirement | Status |
|---|---|
| Load JSON; free-text search on entity and notes; justify storage/search | Done — in-memory load + shared service (see Architecture) |
| HTTP API for the UI; optional filters; fetch by id | Done — `/api/findings`, type/case filters, detail by id |
| Analysts search in Estonian and English | Done — Unicode + accent fold; no translation dictionary |
| MCP: `search_findings`, `get_finding`, `list_cases` on `/mcp`, Streamable HTTP, **2026-07-28** | Done |
| UI: search, type filter, highlighted results | Done |
| UI: detail with source link | Done — http(s) only |
| Runs with Podman | Done — `Containerfile` |
| README: setup/run, architecture, data assumptions | This file |
| No squash; public repo + unlock code via application form | Process for the applicant — unlock code not stored in the repo |

## Stack

- Express 5, React 19, Vite, Zod, Vitest, TypeScript (strict)
- MCP TypeScript SDK v2 (`@modelcontextprotocol/server`, `express`, `node`; `client` for tests/examples)
- Spec: https://modelcontextprotocol.io/specification/2026-07-28

## Security boundaries

- Findings are untrusted text; no raw HTML, no auto-fetch/preview of sources.
- MCP tool output is data, not authority over the host model/client.
- Request validation and bounded page sizes; generic 500 bodies (no stacks to clients).
- No authentication: suitable for a localhost demo only. A real investigative deployment would need access control and stronger network posture.
