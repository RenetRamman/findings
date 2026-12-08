# Development roadmap

Use this as a working checklist, not a prescribed commit count. Review and test each increment before committing. Do not squash commits. Suggested commit messages are examples only.

## 1. Bootstrap
- [x] Review assignment, audit and architecture with developer; place unchanged findings.json in data/.
- [x] Verify runtime, framework and official MCP SDK compatibility with revision 2026-07-28 before committing to dependencies.
- [x] Initialize Git, TypeScript, package scripts, lint/format/test tooling and minimal server/frontend structure. Add appropriate ignore files and lockfile.
- [x] Verify basic build/test commands. Suggested commit: `chore: initialize findings explorer`.

## 2. Data boundary and repository
- [x] Validate JSON structure and supported irregularities; preserve original records.
- [x] Normalize timestamps, case associations, type labels and safe URLs; flag conflicts.
- [x] Generate deterministic unique IDs and handle ambiguous source IDs explicitly.
- [x] Test all 1,032 records retained, 1,030 source IDs, 40 cases, null/missing notes, unsafe URLs and ID conflicts.
- [x] Decide whether duplicate indicators are worthwhile; do not deduplicate destructively.
Suggested commit: `feat: load and normalize findings without losing evidence`.

## 3. Shared search service
- [x] Implement Unicode-aware lexical search, case/type filters, deterministic ranking and bounded pagination.
- [x] Implement finding lookup and case listing; decide original-text match span contract.
- [x] Test exact/prefix/substring ranking, partial technical identifiers, punctuation, empty query, mixed case, Estonian accents, decomposed Unicode, null notes, invalid filters and stable ordering.
Suggested commit: `feat: add deterministic findings search`.

## 4. REST API
- [x] Expose search, detail and optional case endpoints; validate inputs and define error responses.
- [x] Test request/response behavior and ambiguity handling using integration tests.
Suggested commit: `feat: expose findings HTTP API`.

## 5. MCP interface
- [x] Read the exact specification and compatible SDK documentation; explain transport and lifecycle choices.
- [x] Implement all three tools on /mcp, using shared service and structured results where supported.
- [x] Verify protocol revision, transport, tool discovery/calls, argument errors, missing IDs and consistency with REST. Ensure untrusted notes remain data.
Suggested commit: `feat: expose findings through MCP streamable HTTP`.

## 6. Analyst UI
- [x] Implement accessible search, type filter, results, loading/empty/error states and pagination.
- [x] Implement safe highlighting and detail view; source links only for allowed URLs.
- [x] Test hostile markup, malicious URL schemes, missing values, Unicode spans and keyboard interaction.
Suggested commit: `feat: build analyst search and detail views`.

## 7. Podman and acceptance checks
- [x] Add production Containerfile; build and run with Podman. Check frontend, REST and MCP against the running container.
- [x] Run tests, typecheck, lint and production build. Document any untested behavior honestly.
- [x] Check repository contains no unlocking code, credentials or unrelated private data. Confirm public sharing of the supplied fictional dataset is appropriate; otherwise document how to supply it locally.
Suggested commit: `build: package application for Podman`.

Note: Containerfile + `.dockerignore` are in place. On the development workstation used for Milestone 7, Podman was unavailable and Docker required elevated socket access, so image build/run was not executed there; production-equivalent `HOST=0.0.0.0` smoke tests and unit/integration checks were. Re-verify with the README Podman commands where Podman is available.

## 8. README and submission
- [ ] Document prerequisites, exact setup/build/run/test commands, Podman instructions and MCP usage examples verified against the implementation.
- [ ] Explain storage/search choice, multilingual semantics, data inconsistencies, preservation policies, security boundaries and limitations.
- [ ] Compare implementation against every requirement in assignment.md. Remove stale planning claims or mark them superseded.
- [ ] Review public repository and unsquashed history; submit repository URL and personal unlock code only through the application form.
Suggested commit: `docs: document architecture and verification`.
