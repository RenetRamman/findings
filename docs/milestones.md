# Development roadmap

Use this as a working checklist, not a prescribed commit count. Review and test each increment before committing. Do not squash commits. Suggested commit messages are examples only.

## 1. Bootstrap
- [ ] Review assignment, audit and architecture with developer; place unchanged findings.json in data/.
- [ ] Verify runtime, framework and official MCP SDK compatibility with revision 2026-07-28 before committing to dependencies.
- [ ] Initialize Git, TypeScript, package scripts, lint/format/test tooling and minimal server/frontend structure. Add appropriate ignore files and lockfile.
- [ ] Verify basic build/test commands. Suggested commit: `chore: initialize findings explorer`.

## 2. Data boundary and repository
- [ ] Validate JSON structure and supported irregularities; preserve original records.
- [ ] Normalize timestamps, case associations, type labels and safe URLs; flag conflicts.
- [ ] Generate deterministic unique IDs and handle ambiguous source IDs explicitly.
- [ ] Test all 1,032 records retained, 1,030 source IDs, 40 cases, null/missing notes, unsafe URLs and ID conflicts.
- [ ] Decide whether duplicate indicators are worthwhile; do not deduplicate destructively.
Suggested commit: `feat: load and normalize findings without losing evidence`.

## 3. Shared search service
- [ ] Implement Unicode-aware lexical search, case/type filters, deterministic ranking and bounded pagination.
- [ ] Implement finding lookup and case listing; decide original-text match span contract.
- [ ] Test exact/prefix/substring ranking, partial technical identifiers, punctuation, empty query, mixed case, Estonian accents, decomposed Unicode, null notes, invalid filters and stable ordering.
Suggested commit: `feat: add deterministic findings search`.

## 4. REST API
- [ ] Expose search, detail and optional case endpoints; validate inputs and define error responses.
- [ ] Test request/response behavior and ambiguity handling using integration tests.
Suggested commit: `feat: expose findings HTTP API`.

## 5. MCP interface
- [ ] Read the exact specification and compatible SDK documentation; explain transport and lifecycle choices.
- [ ] Implement all three tools on /mcp, using shared service and structured results where supported.
- [ ] Verify protocol revision, transport, tool discovery/calls, argument errors, missing IDs and consistency with REST. Ensure untrusted notes remain data.
Suggested commit: `feat: expose findings through MCP streamable HTTP`.

## 6. Analyst UI
- [ ] Implement accessible search, type filter, results, loading/empty/error states and pagination.
- [ ] Implement safe highlighting and detail view; source links only for allowed URLs.
- [ ] Test hostile markup, malicious URL schemes, missing values, Unicode spans and keyboard interaction.
Suggested commit: `feat: build analyst search and detail views`.

## 7. Podman and acceptance checks
- [ ] Add production Containerfile; build and run with Podman. Check frontend, REST and MCP against the running container.
- [ ] Run tests, typecheck, lint and production build. Document any untested behavior honestly.
- [ ] Check repository contains no unlocking code, credentials or unrelated private data. Confirm public sharing of the supplied fictional dataset is appropriate; otherwise document how to supply it locally.
Suggested commit: `build: package application for Podman`.

## 8. README and submission
- [ ] Document prerequisites, exact setup/build/run/test commands, Podman instructions and MCP usage examples verified against the implementation.
- [ ] Explain storage/search choice, multilingual semantics, data inconsistencies, preservation policies, security boundaries and limitations.
- [ ] Compare implementation against every requirement in assignment.md. Remove stale planning claims or mark them superseded.
- [ ] Review public repository and unsquashed history; submit repository URL and personal unlock code only through the application form.
Suggested commit: `docs: document architecture and verification`.
