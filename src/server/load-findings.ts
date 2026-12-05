import { readFile } from "node:fs/promises";
import {
  FindingsLoadError,
  buildFindingsRepositoryFromData,
  type FindingsRepository,
} from "../lib/findings/index.js";

/** Read findings.json from disk and build the in-memory repository. */
export async function loadFindingsRepository(
  filePath: string,
): Promise<FindingsRepository> {
  let text: string;
  try {
    text = await readFile(filePath, "utf8");
  } catch (error) {
    throw new FindingsLoadError(
      `Unable to read findings file at ${filePath}`,
      { cause: error },
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(text) as unknown;
  } catch (error) {
    throw new FindingsLoadError(
      `Findings file is not valid JSON: ${filePath}`,
      { cause: error },
    );
  }

  return buildFindingsRepositoryFromData(json);
}
