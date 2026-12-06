import { useEffect, useId, useState, type FormEvent } from "react";
import { FINDING_TYPES } from "../lib/findings/types.js";
import type { PublicSearchResponse } from "../lib/findings/public.js";
import { ApiError, searchFindings } from "./findings-api.js";
import { HighlightedText } from "./HighlightedText.js";
import { detailHash, searchHash } from "./routing.js";

const PAGE_SIZE = 50;

type SearchPageProps = {
  q: string;
  type: string;
  offset: number;
};

export function SearchPage({ q, type, offset }: SearchPageProps) {
  const formId = useId();
  const [queryInput, setQueryInput] = useState(q);
  const [typeInput, setTypeInput] = useState(type);
  const [data, setData] = useState<PublicSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setQueryInput(q);
    setTypeInput(type);
  }, [q, type]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    void searchFindings(
      {
        q,
        type: type || undefined,
        limit: PAGE_SIZE,
        offset,
      },
      controller.signal,
    )
      .then((response) => {
        setData(response);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setData(null);
        setLoading(false);
        if (err instanceof ApiError) {
          setError(err.message);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Search failed");
        }
      });

    return () => controller.abort();
  }, [q, type, offset]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    window.location.hash = searchHash({
      q: queryInput.trim(),
      type: typeInput,
      offset: 0,
    });
  }

  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : offset + 1;
  const to = data ? Math.min(offset + data.results.length, total) : 0;
  const canPrev = offset > 0;
  const canNext = data ? offset + data.results.length < total : false;

  return (
    <section aria-labelledby={`${formId}-heading`}>
      <h2 id={`${formId}-heading`}>Search findings</h2>

      <form className="search-form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor={`${formId}-q`}>Query</label>
          <input
            id={`${formId}-q`}
            name="q"
            type="search"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder="Entity or notes (leave empty to browse)"
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor={`${formId}-type`}>Type</label>
          <select
            id={`${formId}-type`}
            name="type"
            value={typeInput}
            onChange={(event) => setTypeInput(event.target.value)}
          >
            <option value="">All types</option>
            {FINDING_TYPES.map((findingType) => (
              <option key={findingType} value={findingType}>
                {findingType}
              </option>
            ))}
          </select>
        </div>

        <button type="submit">Search</button>
      </form>

      <div className="status-row" aria-live="polite">
        {loading && <p>Loading results…</p>}
        {!loading && error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && data && (
          <p>
            {total === 0
              ? "No findings match."
              : `Showing ${from}–${to} of ${total}`}
          </p>
        )}
      </div>

      {!loading && !error && data && data.results.length > 0 && (
        <ul className="results">
          {data.results.map(({ finding, matches }) => (
            <li key={finding.id}>
              <a href={detailHash(finding.id)}>
                <span className="result-type">{finding.type}</span>
                <span className="result-entity">
                  <HighlightedText
                    text={finding.entity}
                    matches={matches}
                    field="entity"
                  />
                </span>
              </a>
              {finding.notes !== null && (
                <p className="result-notes">
                  <HighlightedText
                    text={finding.notes}
                    matches={matches}
                    field="notes"
                  />
                </p>
              )}
              {finding.notes === null && (
                <p className="result-notes muted">No notes</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {!loading && !error && data && total > 0 && (
        <div className="pagination">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() =>
              (window.location.hash = searchHash({
                q,
                type,
                offset: Math.max(0, offset - PAGE_SIZE),
              }))
            }
          >
            Previous
          </button>
          <button
            type="button"
            disabled={!canNext}
            onClick={() =>
              (window.location.hash = searchHash({
                q,
                type,
                offset: offset + PAGE_SIZE,
              }))
            }
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
