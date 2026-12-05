import { describe, expect, it } from "vitest";
import { APP_NAME, APP_VERSION } from "./app-info.js";

describe("app-info", () => {
  it("exposes a stable application name and version", () => {
    expect(APP_NAME).toBe("Findings Explorer");
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
