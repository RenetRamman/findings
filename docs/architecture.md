# Architecture

Status: **implemented** (see root [README.md](../README.md) for the submission-facing description). This file retains the design rationale used during development.

## Stack and deployment

Node.js + strict TypeScript; Express for HTTP (chosen after checking official MCP SDK Express/Node adapters); React + Vite for UI; Zod for runtime validation; Vitest for tests. Dependencies are pinned via the lockfile. Official MCP TypeScript SDK v2 targets specification revision **2026-07-28**: https://modelcontextprotocol.io/specification/2026-07-28 .

One production container serves the built frontend, REST API and MCP endpoint on a single port. Multi-stage `Containerfile`, non-root runtime, dataset baked in (override with `FINDINGS_PATH`). Development uses a Vite proxy to the backend. No database or external AI service.

## Data flow

```text
JSON -> validation -> normalization -> in-memory repository
                                          |
                                   findings service
                                    /            \
                               REST API      MCP tools
                                  |
                               React UI
```

Load once at startup. The dataset is ~280 KiB and read-only; a linear scan of 1,032 records is simple, predictable and sufficient. Precompute normalized search values. Index unique application IDs with a Map. Validate root shape and record fields; fail startup clearly for unsupported input rather than silently dropping evidence.

## Model

Application `id`, `originalId`, original record (internal), display `entity`, normalized declared `type`, `originalType`, `caseIds`, original `sourceUrl`, nullable `safeSourceUrl`, UTC `observedAt`, nullable `notes`, typed warnings, `possibleDuplicateIds`. Derived search fields stay internal. Inferred type is exposed only as a signal when useful; uncertain classifications are not overwritten.

## Search contract

Trimmed, case-insensitive Unicode substring search over entity and notes; accent-insensitive matching for Estonian keyboard convenience. Preserve punctuation in IPs, domains, emails and wallets. Rank exact entity matches first, then prefixes, entity substrings, then note matches; prefer accent-sensitive matches within comparable ranks. Tie-break: UTC timestamp descending, then ID. Empty query browses all findings subject to filters. Whole-query substring only (no multi-term AND). No translation, stemming or fuzzy matching. Limitation: `phishing` does not match `õngitsus`.

Match spans are UTF-16 offsets into original display text. UI builds safe text segments with `<mark>` elements.

## Interfaces

REST: `GET /api/findings?q=&type=&caseId=&limit=&offset=`; `GET /api/findings/:id`; `GET /api/cases`; `GET /health`. Bounded page size (50 default, 100 max).

MCP `/mcp`: `search_findings`, `get_finding`, `list_cases` — same service as REST. Streamable HTTP via SDK `createMcpHandler`. Localhost Host/Origin guards for the demo.

UI: search input, type filter, results, pagination, safe highlighting, detail with conditional source link. Hash routes preserve search query/type/offset when returning from detail.

## Security and scope

Treat findings as untrusted text. Absolute HTTP(S) source links only. Validate arguments, constrain sizes, avoid leaking internal errors. Prefer localhost exposure for the demo; no authentication platform.
