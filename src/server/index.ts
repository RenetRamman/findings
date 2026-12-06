import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APP_NAME, APP_VERSION } from "../lib/app-info.js";
import {
  FindingsLoadError,
  createFindingsService,
} from "../lib/findings/index.js";
import { createApp } from "./app.js";
import { loadFindingsRepository } from "./load-findings.js";
import { createFindingsMcpHandler } from "./mcp.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "127.0.0.1";
const FINDINGS_PATH =
  process.env.FINDINGS_PATH ??
  path.resolve(process.cwd(), "data/findings.json");

/** Always the built UI, whether running from src/ via tsx or from dist/. */
const CLIENT_DIST = path.resolve(__dirname, "../../dist/client");

async function main(): Promise<void> {
  const repository = await loadFindingsRepository(FINDINGS_PATH);
  const service = createFindingsService(repository);
  const mcpHandler = createFindingsMcpHandler(service);

  const app = createApp({
    service,
    mcpHandler,
    health: {
      name: APP_NAME,
      version: APP_VERSION,
      findings: repository.size,
      cases: repository.listCases().length,
    },
  });

  const clientReady = fs.existsSync(path.join(CLIENT_DIST, "index.html"));
  if (clientReady) {
    app.use(express.static(CLIENT_DIST));
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api") || req.path.startsWith("/mcp")) {
        next();
        return;
      }
      res.sendFile(path.join(CLIENT_DIST, "index.html"), (err) => {
        if (err) {
          next();
        }
      });
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(
      `${APP_NAME} listening on http://${HOST}:${PORT} (${repository.size} findings loaded)`,
    );
    if (!clientReady) {
      console.log(
        "Built UI not found; use Vite at http://127.0.0.1:5173 during development (npm run dev).",
      );
    }
  });
}

main().catch((error: unknown) => {
  if (error instanceof FindingsLoadError) {
    console.error(`Failed to load findings: ${error.message}`);
  } else {
    console.error(error);
  }
  process.exit(1);
});
