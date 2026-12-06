import { readFileSync } from "node:fs";
import path from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  buildFindingsRepositoryFromData,
  createFindingsService,
} from "../lib/findings/index.js";
import { createApp } from "./app.js";

const DATA_PATH = path.resolve(process.cwd(), "data/findings.json");

function createTestApp() {
  const json = JSON.parse(readFileSync(DATA_PATH, "utf8")) as unknown;
  const repository = buildFindingsRepositoryFromData(json);
  const service = createFindingsService(repository);
  return createApp({
    service,
    health: { findings: repository.size },
  });
}

describe("REST API", () => {
  const app = createTestApp();

  it("searches findings with pagination and match spans", async () => {
    const response = await request(app)
      .get("/api/findings")
      .query({ q: "Öökull", limit: "5", offset: "0" })
      .expect(200);

    expect(response.body.total).toBeGreaterThan(0);
    expect(response.body.limit).toBe(5);
    expect(response.body.offset).toBe(0);
    expect(response.body.results.length).toBeLessThanOrEqual(5);
    expect(response.body.results[0].finding.entity).toBeTypeOf("string");
    expect(response.body.results[0].matches.length).toBeGreaterThan(0);
    expect(response.body.results[0].finding.original).toBeUndefined();
  });

  it("browses with type filter when query is empty", async () => {
    const response = await request(app)
      .get("/api/findings")
      .query({ type: "wallet", limit: "10" })
      .expect(200);

    expect(response.body.results.length).toBeGreaterThan(0);
    expect(
      response.body.results.every(
        (hit: { finding: { type: string } }) => hit.finding.type === "wallet",
      ),
    ).toBe(true);
  });

  it("returns a finding by application id", async () => {
    const response = await request(app)
      .get("/api/findings/F-10327")
      .expect(200);

    expect(response.body.finding.id).toBe("F-10327");
    expect(response.body.finding.entity).toBe("198.51.100.237");
    expect(response.body.finding.safeSourceUrl).toMatch(/^https:/);
  });

  it("requires percent-encoding for suffixed conflict ids", async () => {
    const response = await request(app)
      .get("/api/findings/F-10578%231")
      .expect(200);

    expect(response.body.finding.id).toBe("F-10578#1");
    expect(response.body.finding.originalId).toBe("F-10578");
  });

  it("returns 409 for ambiguous source ids", async () => {
    const response = await request(app)
      .get("/api/findings/F-10578")
      .expect(409);

    expect(response.body.error.code).toBe("ambiguous_finding_id");
    expect(response.body.error.candidateIds).toEqual([
      "F-10578#1",
      "F-10578#2",
    ]);
  });

  it("returns 404 for unknown findings", async () => {
    const response = await request(app)
      .get("/api/findings/F-does-not-exist")
      .expect(404);

    expect(response.body.error.code).toBe("finding_not_found");
  });

  it("returns 400 for invalid pagination", async () => {
    const response = await request(app)
      .get("/api/findings")
      .query({ limit: "999" })
      .expect(400);

    expect(response.body.error.code).toBe("invalid_search_params");
  });

  it("lists cases", async () => {
    const response = await request(app).get("/api/cases").expect(200);
    expect(response.body.cases).toHaveLength(40);
    expect(response.body.cases[0]).toEqual({
      caseId: "C-101",
      findingCount: expect.any(Number),
    });
  });

  it("does not leak stack traces on errors", async () => {
    const response = await request(app)
      .get("/api/findings/F-missing")
      .expect(404);

    expect(response.body.stack).toBeUndefined();
    expect(response.body.error.stack).toBeUndefined();
  });
});
