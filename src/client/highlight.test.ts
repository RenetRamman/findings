import { describe, expect, it } from "vitest";
import { highlightSegments } from "./highlight.js";
import type { MatchSpan } from "../lib/findings/text-match.js";

describe("highlightSegments", () => {
  it("returns plain text when there are no matches", () => {
    expect(highlightSegments("hello", [], "entity")).toEqual([
      { text: "hello", highlight: false },
    ]);
  });

  it("keeps hostile markup as literal text segments", () => {
    const text = `<script>alert("xss")</script><img src=x onerror=alert(1)>`;
    const matches: MatchSpan[] = [
      { field: "notes", start: 0, end: 8, accentSensitive: true },
    ];
    const segments = highlightSegments(text, matches, "notes");
    expect(segments.map((s) => s.text).join("")).toBe(text);
    expect(segments.some((s) => s.text.includes("<script>"))).toBe(true);
    expect(segments[0]).toEqual({ text: "<script>", highlight: true });
  });

  it("maps Unicode spans onto original characters", () => {
    const text = "Öökull";
    const matches: MatchSpan[] = [
      { field: "entity", start: 0, end: text.length, accentSensitive: false },
    ];
    expect(highlightSegments(text, matches, "entity")).toEqual([
      { text: "Öökull", highlight: true },
    ]);
  });

  it("ignores spans for other fields and merges overlaps", () => {
    const text = "abcdef";
    const matches: MatchSpan[] = [
      { field: "notes", start: 0, end: 2, accentSensitive: true },
      { field: "entity", start: 1, end: 3, accentSensitive: true },
      { field: "entity", start: 2, end: 4, accentSensitive: true },
    ];
    expect(highlightSegments(text, matches, "entity")).toEqual([
      { text: "a", highlight: false },
      { text: "bcd", highlight: true },
      { text: "ef", highlight: false },
    ]);
  });
});
