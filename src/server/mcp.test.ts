import { readFileSync } from "node:fs";
import path from "node:path";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildFindingsRepositoryFromData,
  createFindingsService,
} from "../lib/findings/index.js";
import { createFindingsMcpHandler } from "./mcp.js";

const DATA_PATH = path.resolve(process.cwd(), "data/findings.json");

type Connected = {
  client: Client;
  handler: ReturnType<typeof createFindingsMcpHandler>;
};

async function connectClient(): Promise<Connected> {
  const json = JSON.parse(readFileSync(DATA_PATH, "utf8")) as unknown;
  const service = createFindingsService(
    buildFindingsRepositoryFromData(json),
  );
  const handler = createFindingsMcpHandler(service);
  const transport = new StreamableHTTPClientTransport(
    new URL("http://127.0.0.1/mcp"),
    {
      fetch: (url, init) => handler.fetch(new Request(url, init)),
    },
  );
  const client = new Client(
    { name: "findings-test", version: "0.1.0" },
    { versionNegotiation: { mode: "auto" } },
  );
  await client.connect(transport);
  return { client, handler };
}

describe("MCP findings tools", () => {
  let connected: Connected | undefined;

  afterEach(async () => {
    if (!connected) {
      return;
    }
    await connected.client.close();
    await connected.handler.close();
    connected = undefined;
  });

  it("negotiates protocol 2026-07-28 and lists the three tools", async () => {
    connected = await connectClient();
    expect(connected.client.getNegotiatedProtocolVersion()).toBe("2026-07-28");
    expect(connected.client.getProtocolEra()).toBe("modern");

    const tools = await connected.client.listTools();
    const names = tools.tools.map((tool) => tool.name).sort();
    expect(names).toEqual(["get_finding", "list_cases", "search_findings"]);
  });

  it("search_findings returns structured results consistent with the shared service", async () => {
    connected = await connectClient();
    const result = await connected.client.callTool({
      name: "search_findings",
      arguments: { q: "Öökull", limit: 5 },
    });

    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as {
      total: number;
      results: Array<{ finding: { entity: string }; matches: unknown[] }>;
      evidenceWarning: string;
    };
    expect(structured.total).toBeGreaterThan(0);
    expect(structured.results.length).toBeLessThanOrEqual(5);
    expect(structured.results[0]?.matches.length).toBeGreaterThan(0);
    expect(structured.evidenceWarning).toMatch(/untrusted evidence/i);
  });

  it("get_finding returns a finding and treats missing/ambiguous IDs as tool errors", async () => {
    connected = await connectClient();

    const ok = await connected.client.callTool({
      name: "get_finding",
      arguments: { id: "F-10327" },
    });
    expect(ok.isError).toBeFalsy();
    expect(
      (ok.structuredContent as { finding: { id: string } }).finding.id,
    ).toBe("F-10327");

    const missing = await connected.client.callTool({
      name: "get_finding",
      arguments: { id: "F-missing" },
    });
    expect(missing.isError).toBe(true);

    const ambiguous = await connected.client.callTool({
      name: "get_finding",
      arguments: { id: "F-10578" },
    });
    expect(ambiguous.isError).toBe(true);
    const text = (ambiguous.content as Array<{ type: string; text: string }>)
      .map((part) => part.text)
      .join(" ");
    expect(text).toMatch(/ambiguous/i);
  });

  it("list_cases returns forty normalized cases", async () => {
    connected = await connectClient();
    const result = await connected.client.callTool({
      name: "list_cases",
      arguments: {},
    });
    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as {
      cases: Array<{ caseId: string; findingCount: number }>;
    };
    expect(structured.cases).toHaveLength(40);
    expect(structured.cases[0]?.caseId).toBe("C-101");
  });

  it("rejects invalid search arguments via tool error", async () => {
    connected = await connectClient();
    const result = await connected.client.callTool({
      name: "search_findings",
      arguments: { limit: 999 },
    });
    expect(result.isError).toBe(true);
  });
});
