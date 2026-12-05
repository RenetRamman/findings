# Findings Explorer

Read-only OSINT findings explorer for a recruitment exercise. Search and browse artifacts over HTTP, with an MCP interface planned on `/mcp`.

This README will grow with architecture decisions and data-handling notes as milestones land. Current status: **Milestone 1 bootstrap** (tooling and shells only).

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

- API / future MCP: `http://127.0.0.1:3000`
- Vite UI (proxies `/api`, `/mcp`, `/health`): `http://127.0.0.1:5173`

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

- `src/server` — Express HTTP server
- `src/client` — React + Vite UI
- `src/lib` — shared logic (search/repository will live here)
- `data/findings.json` — immutable input evidence
- `docs/` — assignment, audit, architecture, milestones

## Stack (pinned for Milestone 1)

- Express 5, React 19, Vite, Zod, Vitest, TypeScript (strict)
- MCP TypeScript SDK v2 (`@modelcontextprotocol/server`, `express`, `node`) targeting protocol revision **2026-07-28** (wired in a later milestone)
