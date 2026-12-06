import type { MatchSpan } from "../lib/findings/text-match.js";
import { highlightSegments } from "./highlight.js";

type HighlightedTextProps = {
  text: string;
  matches: readonly MatchSpan[];
  field: MatchSpan["field"];
};

/** Render text with <mark> highlights; text is never interpreted as HTML. */
export function HighlightedText({
  text,
  matches,
  field,
}: HighlightedTextProps) {
  const segments = highlightSegments(text, matches, field);
  if (segments.length === 0) {
    return null;
  }

  return (
    <>
      {segments.map((segment, index) =>
        segment.highlight ? (
          <mark key={index}>{segment.text}</mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}
