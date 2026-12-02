# Proposed architecture

Status: planning proposal, not implemented. Review with the developer before adopting. Prioritize a correct, small solution over an elaborate platform.

## Stack and deployment

Node.js + strict TypeScript; Fastify or Express for HTTP (choose after checking official MCP SDK integration); React + Vite for UI; runtime validation using Zod or equivalent; Vitest for tests. Pin dependency versions and commit the lockfile. Verify the official MCP TypeScript SDK and Streamable HTTP support for the required 2026-07-28 revision before installing it; do not assume an SDK major version is sufficient. Official specification: https://modelcontextprotocol.io/specification/2026-07-28 .

Prefer one production container serving the built frontend, REST API and MCP endpoint on a single port. Use a multi-stage Containerfile, non-root runtime and read-only input where practical. Development may use Vite proxy to the backend. No database or external AI service is necessary for the initial scope.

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

Load once at startup. The dataset is ~280 KiB and read-only; a linear scan of 1,032 records is simple, predictable and sufficient pending measurement. Precompute normalized search values. Index unique application IDs with a Map. Validate root shape and record fields; distinguish supported irregularities from unsupported malformed input. Fail startup clearly for unsupported input rather than silently dropping evidence.

## Model

Suggested fields: application `id`, `originalId`, original record (internally), display `entity`, normalized declared `type`, `originalType`, `caseIds`, original `sourceUrl`, nullable `safeSourceUrl`, UTC `observedAt`, nullable `notes`, typed warnings. Keep derived search fields internal. Use a separate inferred type only if useful; do not overwrite uncertain classifications. Decide how to represent invalid timestamps if encountered. See data-analysis.md for specific ID and case policies.

## Search contract

Proposed baseline: trimmed, case-insensitive Unicode substring search over entity and notes; support accent-insensitive matching for Estonian keyboard convenience. Preserve punctuation in IPs, domains, email addresses and wallets. Use canonical normalization plus case folding; accent folding is a retrieval convenience, not identity equivalence. Rank exact entity matches first, then prefixes, entity substrings, then note matches; prefer accent-sensitive matches within comparable ranks. Break ties deterministically (e.g. UTC timestamp descending, then ID). Empty query browses all findings subject to filters. Start with whole-query substring semantics; discuss multi-term AND behavior before adding it. Translation, stemming and fuzzy matching are not baseline requirements. Document the limitation that phishing does not automatically match õngitsus.

Return match spans in original display text (UTF-16 offsets if using JavaScript slices) or use a shared matching utility on the client. Never assume normalized string offsets map directly to original text; test decomposed characters and expansions. Render safe text segments with mark elements. Avoid regex injection by using literal search or escaping user queries.

## Interfaces

Proposed REST endpoints: GET /api/findings?q=&type=&caseId=&limit=&offset=; GET /api/findings/:id; optionally GET /api/cases. Search response includes results, total, pagination and match information. Use bounded page size (e.g. 50 default, 100 max), validate filters, distinguish invalid requests from not found and ambiguous ID responses.

MCP `/mcp`: `search_findings` (query, optional type/case and pagination), `get_finding` (application ID), `list_cases` (normalized case identifiers and optional counts). All use the same service as REST. Define input/output schemas, document untrusted evidence, and follow the exact revision's transport, negotiation and error requirements. Verify with a compatible MCP client or protocol-level integration tests. Do not copy older tutorials blindly.

UI: search input, type filter, results count, pagination, safely highlighted entity/notes, accessible detail view with source link only if allowed. Display missing values and warnings clearly. Handle loading, empty and error states. Preserve keyboard accessibility. No need for elaborate visual design.

## Security and scope

Treat findings as untrusted text; no raw HTML, automatic URL fetches or execution of notes. Permit only absolute HTTP(S) source links; use safe external link attributes. Validate HTTP/MCP arguments, constrain sizes and avoid leaking internal errors. Check origin/host handling and binding requirements from the required MCP revision. Prefer localhost exposure for the demo; document no authentication and that a real investigative deployment requires access control and additional safeguards.

## Decisions to confirm

Framework and SDK versions; type conflict policy; unique ID strategy; exact versus accent-folded ranking; pagination and query semantics; whether to include duplicate warnings, case filter and raw record display. Record final choices and rationale in README as implemented, not as aspirations.
