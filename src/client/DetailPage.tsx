import { useEffect, useState } from "react";
import type { PublicFinding } from "../lib/findings/public.js";
import { ApiError, getFinding } from "./findings-api.js";
import { searchHash } from "./routing.js";

type DetailPageProps = {
  id: string;
};

export function DetailPage({ id }: DetailPageProps) {
  const [finding, setFinding] = useState<PublicFinding | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<string[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setCandidates(null);
    setFinding(null);

    void getFinding(id, controller.signal)
      .then((result) => {
        setFinding(result);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setLoading(false);
        if (err instanceof ApiError) {
          setError(err.message);
          if (err.body.error.candidateIds) {
            setCandidates([...err.body.error.candidateIds]);
          }
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to load finding");
        }
      });

    return () => controller.abort();
  }, [id]);

  return (
    <section aria-labelledby="detail-heading">
      <p>
        <a href={searchHash()}>← Back to search</a>
      </p>
      <h2 id="detail-heading">Finding detail</h2>

      {loading && <p>Loading finding…</p>}
      {!loading && error && (
        <div className="error" role="alert">
          <p>{error}</p>
          {candidates && candidates.length > 0 && (
            <ul>
              {candidates.map((candidate) => (
                <li key={candidate}>
                  <a href={`#/f/${encodeURIComponent(candidate)}`}>
                    {candidate}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!loading && finding && (
        <dl className="detail">
          <div>
            <dt>Application ID</dt>
            <dd>
              <code>{finding.id}</code>
            </dd>
          </div>
          <div>
            <dt>Original ID</dt>
            <dd>
              <code>{finding.originalId}</code>
            </dd>
          </div>
          <div>
            <dt>Entity</dt>
            <dd>{finding.entity}</dd>
          </div>
          {finding.originalEntity !== finding.entity && (
            <div>
              <dt>Original entity</dt>
              <dd>{finding.originalEntity}</dd>
            </div>
          )}
          <div>
            <dt>Type</dt>
            <dd>
              {finding.type}
              {finding.originalType !== finding.type && (
                <span className="muted"> (raw: {finding.originalType})</span>
              )}
            </dd>
          </div>
          {finding.inferredType && (
            <div>
              <dt>Inferred type</dt>
              <dd>{finding.inferredType}</dd>
            </div>
          )}
          <div>
            <dt>Cases</dt>
            <dd>
              {finding.caseIds.length === 0
                ? "Unassigned"
                : finding.caseIds.join(", ")}
            </dd>
          </div>
          <div>
            <dt>Observed at (UTC)</dt>
            <dd>{finding.observedAt}</dd>
          </div>
          <div>
            <dt>Notes</dt>
            <dd className="notes-block">
              {finding.notes === null ? (
                <span className="muted">No notes</span>
              ) : (
                finding.notes
              )}
            </dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>
              {finding.safeSourceUrl ? (
                <a
                  href={finding.safeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {finding.sourceUrl}
                </a>
              ) : (
                <>
                  <span>{finding.sourceUrl || "(empty)"}</span>
                  <span className="muted"> — not a safe http(s) link</span>
                </>
              )}
            </dd>
          </div>
          {finding.possibleDuplicateIds.length > 0 && (
            <div>
              <dt>Possible duplicates</dt>
              <dd>
                <ul className="plain-list">
                  {finding.possibleDuplicateIds.map((dupId) => (
                    <li key={dupId}>
                      <a href={`#/f/${encodeURIComponent(dupId)}`}>{dupId}</a>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          {finding.warnings.length > 0 && (
            <div>
              <dt>Warnings</dt>
              <dd>
                <ul className="plain-list">
                  {finding.warnings.map((warning, index) => (
                    <li key={`${warning.code}-${index}`}>
                      <strong>{warning.code}</strong>: {warning.message}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
