import type { MatchSpan } from "../lib/findings/text-match.js";

export type TextSegment = {
  text: string;
  highlight: boolean;
};

/**
 * Split display text into safe plain-text segments using UTF-16 match spans.
 * Overlapping spans are merged. Never interprets markup — callers must render
 * segment.text as React/text children, not HTML.
 */
export function highlightSegments(
  text: string,
  matches: readonly MatchSpan[],
  field: MatchSpan["field"],
): TextSegment[] {
  const spans = matches
    .filter((match) => match.field === field)
    .map((match) => ({
      start: Math.max(0, Math.min(match.start, text.length)),
      end: Math.max(0, Math.min(match.end, text.length)),
    }))
    .filter((span) => span.end > span.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const merged: Array<{ start: number; end: number }> = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (!last || span.start > last.end) {
      merged.push({ ...span });
    } else {
      last.end = Math.max(last.end, span.end);
    }
  }

  if (merged.length === 0) {
    return text.length === 0 ? [] : [{ text, highlight: false }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const span of merged) {
    if (span.start > cursor) {
      segments.push({
        text: text.slice(cursor, span.start),
        highlight: false,
      });
    }
    segments.push({
      text: text.slice(span.start, span.end),
      highlight: true,
    });
    cursor = span.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlight: false });
  }
  return segments;
}
