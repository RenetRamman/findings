# Dataset audit

Observed from the supplied `findings.json`, parsed in full. Handling for these issues is implemented as described in the root README; this file remains the audit trail of what was found in the data.

## Structure and counts

- 286,906 bytes (~280 KiB), root object with `_meta` and `findings`.
- Metadata describes fictional OSINT findings, seed 1337, count 1032; actual count agrees.
- 1,032 records, 1,030 distinct source IDs, 40 normalized case IDs (C-101 through C-140).
- All records have string `id`, `entity`, `type`, `sourceUrl`; all have `caseId` and `observedAt`. `notes` is optional/nullable.

| Raw type | Count |
|---|---:|
| wallet | 184 |
| domain | 178 |
| email | 172 |
| ip | 171 |
| alias | 164 |
| handle | 156 |
| ipv4, ` email `, url, Domain, IP, ALIAS, Handle | 1 each |

## Findings and recommended handling

| Observation | Count | Proposed treatment |
|---|---:|---|
| Conflicting ID groups | 2 | Unique application IDs; preserve source IDs |
| Missing notes | 4 | Nullable display/search model |
| Explicit null notes | 3 | Nullable display/search model |
| Leading/trailing entity whitespace | 4 | Trim derived value, preserve raw |
| Nonstandard raw types | 7 | Normalize labels and flag conflicts |
| Case string with whitespace/case discrepancy | 1 | Trim and uppercase derived case ID |
| Case array | 1 | Support multiple cases |
| Null case | 1 | Unassigned, empty case list |
| UTC timestamp strings | 730 | Validate and normalize to UTC |
| Offset timestamp strings | 180 | Convert instant to UTC |
| Integer timestamps | 122 | Interpret as Unix milliseconds, validate |
| Non-HTTP(S) or missing source URLs | 4 | Keep as text, no active link |
| URLs containing utm_ | 7 | Preserve original |
| URLs ending in slash | 5 | Preserve original |
| Notes containing markup-like text | 6 | Render literal text; untrusted MCP content |
| Notes containing non-ASCII characters | 331 | Unicode-aware search (not a language count) |

## Conflicting IDs

- F-10578: wallet in C-103 and domain `sable-nimbus.test` in C-116.
- F-10401: IP `198.51.100.46` in C-140 and handle `pixel_ember17` in C-107.

A map keyed solely by source ID silently overwrites evidence. Proposed application ID policy: retain unique source IDs; assign deterministic suffixed IDs to all occurrences of conflicting IDs, reserve against collisions, and return a clear ambiguity error when an unsuffixed conflicting source ID is requested. Expose both IDs. Stability across reordered/revised files is not guaranteed by occurrence-based suffixes; document that limitation.

## Types

| ID | Raw type | Entity shape |
|---|---|---|
| F-10788 | ipv4 | domain |
| F-10917 | ` email ` | email |
| F-10142 | url | email |
| F-10819 | Domain | IPv4 |
| F-10582 | IP | handle-like |
| F-10276 | ALIAS | handle-like; could legitimately be an alias |
| F-10380 | Handle | email |

Normalize label formatting and known synonyms, retain raw type, and expose discrepancies rather than silently asserting a new classification. A handle and alias cannot reliably be distinguished by syntax. Full validation of all entity shapes remains an implementation task.

## Cases and timestamps

- F-10335: `" c-117"`.
- F-10906: `["C-104", "C-122"]`.
- F-10767: null.
- F-10423: integer timestamp `1790590460000`.
- F-10327: offset timestamp `2026-09-10T14:11:30+03:00`.

Normalize case associations to arrays; count multi-case findings once per associated case. Do not invent a case for unassigned records. Validate timestamps before sorting and preserve the original representation. Do not guess missing timezone or unit for unsupported formats.

## Duplicate observations

Six extra records match another record exactly when excluding ID. A broader heuristic finds 30 two-record groups (including the six exact duplicates), each containing one F-20000–F-20029 record. Comparison key: original case value, trimmed/lowercased type and entity, URL scheme/host/path with trailing slash removed, query excluding utm_ parameters, normalized timestamp instant, and notes value (missing treated as null). This is a dataset-specific heuristic, not evidence identity; URL paths, case-sensitive identifiers and query parameters can be meaningful. Preserve all records. Duplicate indicators are optional; do not merge on this key.

Examples: F-10233 / F-20001 (entity casing), F-10232 / F-20000 (whitespace), F-10845 / F-20028 (tracking parameters).

## Security fixtures

Unsafe/invalid source links: F-10748 (data:), F-10968 (javascript:), F-10930 (missing scheme), F-10381 (empty). Validate absolute HTTP(S) links; display other values as inert text. Sources are fictional; no reachability checks or automatic fetching are needed.

Markup-like notes: F-10062 (script), F-10995 (image event handler), F-10934 (javascript link), F-10056 (bold tag), F-10365 (mark tag), F-10463 (instructions targeting an AI). Treat all as data; never execute or interpret them. Do not use raw HTML rendering for highlights. Test literal display and safe link behavior. MCP consumers must treat returned evidence as untrusted; tool descriptions can communicate this but cannot guarantee client safety.

## Multilingual search examples

Aliases include Öökull, Õunavaras, Šokolaadimees, Jääkaru, Žiletiterav and Jõulupäkapikk. Notes include English and Estonian (e.g. `Kasutaja märgiti õngitsuskampaanias.` and `Seen in phishing kit config for ...`). Support case-insensitive Unicode matching with optional accent folding as proposed in architecture. Test decomposed Unicode and ensure highlights map to original text. Do not use accent folding to identify evidence as identical.
