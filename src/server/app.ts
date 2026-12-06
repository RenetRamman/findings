import {
  localhostHostValidation,
  localhostOriginValidation,
} from "@modelcontextprotocol/express";
import { toNodeHandler } from "@modelcontextprotocol/node";
import type { createMcpHandler } from "@modelcontextprotocol/server";
import express, { type ErrorRequestHandler, type Express } from "express";
import {
  AmbiguousFindingIdError,
  FindingNotFoundError,
  InvalidSearchParamsError,
  type FindingsService,
} from "../lib/findings/index.js";
import {
  toPublicFinding,
  toPublicSearchResponse,
} from "./serialize.js";

type McpHandler = ReturnType<typeof createMcpHandler>;

export type AppOptions = {
  service: FindingsService;
  health?: Record<string, unknown>;
  /** When set, serves Streamable HTTP MCP at `/mcp`. */
  mcpHandler?: McpHandler;
  /**
   * Apply localhost Host/Origin guards in front of `/mcp`.
   * Defaults to true (appropriate for the demo's 127.0.0.1 bind).
   */
  mcpLocalhostGuards?: boolean;
};

function firstQueryValue(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (Array.isArray(value)) {
    const first = value[0];
    return typeof first === "string" ? first : undefined;
  }
  return typeof value === "string" ? value : undefined;
}

function parseOptionalInt(
  raw: string | undefined,
  name: string,
): number | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (raw.trim() === "" || !/^-?\d+$/.test(raw.trim())) {
    throw new InvalidSearchParamsError(`${name} must be an integer`);
  }
  return Number(raw);
}

export function createApp(options: AppOptions): Express {
  const {
    service,
    health = {},
    mcpHandler,
    mcpLocalhostGuards = true,
  } = options;
  const app = express();

  app.disable("x-powered-by");

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", ...health });
  });

  if (mcpHandler) {
    const mcpNodeHandler = toNodeHandler(mcpHandler);
    const mcpMiddleware = (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      void mcpNodeHandler(req, res).catch(next);
    };

    if (mcpLocalhostGuards) {
      app.all(
        "/mcp",
        localhostHostValidation(),
        localhostOriginValidation(),
        mcpMiddleware,
      );
    } else {
      app.all("/mcp", mcpMiddleware);
    }
  }

  app.get("/api/cases", (_req, res) => {
    res.json({ cases: service.listCases() });
  });

  app.get("/api/findings", (req, res, next) => {
    try {
      const result = service.search({
        q: firstQueryValue(req.query.q),
        type: firstQueryValue(req.query.type),
        caseId: firstQueryValue(req.query.caseId),
        limit: parseOptionalInt(firstQueryValue(req.query.limit), "limit"),
        offset: parseOptionalInt(firstQueryValue(req.query.offset), "offset"),
      });
      res.json(toPublicSearchResponse(result));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/findings/:id", (req, res, next) => {
    try {
      const id = req.params.id;
      if (typeof id !== "string" || id.length === 0) {
        throw new InvalidSearchParamsError("id must be a non-empty string");
      }
      const finding = service.getById(id);
      res.json({ finding: toPublicFinding(finding) });
    } catch (error) {
      next(error);
    }
  });

  app.use((req, res, next) => {
    if (req.path.startsWith("/api/")) {
      res.status(404).json({
        error: {
          code: "not_found",
          message: `No route for ${req.method} ${req.path}`,
        },
      });
      return;
    }
    next();
  });

  // Fourth argument is required so Express treats this as error middleware.
  const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
    if (error instanceof InvalidSearchParamsError) {
      res.status(400).json({
        error: { code: error.code, message: error.message },
      });
      return;
    }
    if (error instanceof FindingNotFoundError) {
      res.status(404).json({
        error: {
          code: error.code,
          message: error.message,
          findingId: error.findingId,
        },
      });
      return;
    }
    if (error instanceof AmbiguousFindingIdError) {
      res.status(409).json({
        error: {
          code: error.code,
          message: error.message,
          sourceId: error.sourceId,
          candidateIds: error.candidateIds,
        },
      });
      return;
    }

    console.error(error);
    if (res.headersSent) {
      next(error);
      return;
    }
    res.status(500).json({
      error: {
        code: "internal_error",
        message: "Internal server error",
      },
    });
  };

  app.use(errorHandler);

  return app;
}
