import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadFindingsRepository } from "./load-findings.js";

const DATA_PATH = path.resolve(process.cwd(), "data/findings.json");

describe("loadFindingsRepository", () => {
  it("reads the dataset from disk", async () => {
    const repo = await loadFindingsRepository(DATA_PATH);
    expect(repo.size).toBe(1032);
  });
});
