import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APP_NAME, APP_VERSION } from "../lib/app-info.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "127.0.0.1";

const app = express();

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    name: APP_NAME,
    version: APP_VERSION,
  });
});

const clientDist = path.resolve(__dirname, "../client");
app.use(express.static(clientDist));
app.get("/{*splat}", (req, res, next) => {
  if (req.path.startsWith("/api") || req.path.startsWith("/mcp")) {
    next();
    return;
  }
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (err) {
      next();
    }
  });
});

app.listen(PORT, HOST, () => {
  console.log(`${APP_NAME} listening on http://${HOST}:${PORT}`);
});
