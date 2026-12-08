# Verification record — 8 December 2026

This records observed execution, not planned checks. The fixed search reference date is 2026-12-08. The original six-query snapshot used limited search. Miguel subsequently authorized and configured OpenAI; selected synthetic profile/contact evidence was sent for live semantic verification. Credentials were never printed or included in Git or the review package.

## Commands and outcomes

| Command | Observed outcome |
|---|---|
| `npm install next@latest react@latest react-dom@latest csv-parse zod` plus development dependencies | Installed; npm reported 0 vulnerabilities at installation. Exact versions are locked. |
| `npm run import` | Passed: 968 connection rows, 1,088 messages, 75 contacts, 456 enrichment profiles; 603 network records, 1,035 relationships, 74 unresolved profile URLs, 23 future retrieval dates. No exact duplicate messages in this supplied pack. |
| `npm run evaluate` | Generated all six JSON files and combined results through the application's shared service. All six explicitly degraded. |
| `npm run evaluate:review` | Passed integrity checks on 441 displayed evidence objects and 56 routes. All 15 manually reviewed positive-or-conditional leads were retrieved; this is a small reviewed subset, not corpus recall. |
| `npm test` | **30 passed, 0 failed.** Includes identity ambiguity, CSV quoting, missing enrichment, message duplication, future dates, fixed date boundaries, one-sided interactions, model failure, citation validation, source-based vetoes, paraphrases, plural/synonym retrieval and exclusions. |
| `npm run typecheck` | Passed with exit code 0. |
| `npm run build` | Passed. Next.js 16.5.1 compiled the app and API route; final build emitted no warnings. |
| `PLAYWRIGHT_CHANNEL=chrome npm run test:browser` | **6 passed** against the development server after correcting a test selector. |
| `npm run test:browser` | **6 passed** with the matching downloaded Chromium against the development server. |
| `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 npm run test:browser` | **6 passed in 3.1 seconds** against the built production app, including a clean mobile browser console. |

The production server was started using `npm start -- --port 3001`. Its completed browser result is saved in `output/verification/browser-results.json`; the current screenshots were captured from that production run.

## Browser coverage

- A keyboard-only journey tabs through the requester and request input, submits a search, reaches the evidence disclosure and opens it using Enter.
- All six example buttons make real HTTP requests; result IDs match the evaluator outputs. No canonical ID repeats in a result list.
- Desktop 1440×1000 and mobile 375×812 were captured. Horizontal overflow was checked at 375px and 320px, including expanded evidence.
- Empty results, a deliberately injected 503 response, input preservation and successful retry were exercised. The injected failure is a test simulation, not an observed production outage.
- An earlier response is deliberately delayed while a newer search finishes. The test makes the transport ignore AbortSignal, so request sequencing is checked independently of cancellation.
- Invalid JSON, oversized bodies, invalid requesters and the wrong reference date are rejected by the actual endpoint.
- Source screenshots were visually inspected, including desktop initial/results and the mobile initial/first result. Private message text remains in a separate collapsed disclosure.

Artifacts: `output/verification/desktop-initial.png`, `desktop-results.png`, `desktop-evidence.png`, `mobile-initial.png`, `mobile-first-result.png`, `mobile-results.png`, `mobile-evidence.png`, `request-failure.png` and `browser-results.json`.

## Evaluation boundaries

Strict top-three relevance among the keyword leads is 2/3, 0/3, 1/3, 0/3, 0/3 and 1/3 respectively under the deliberately conservative reviewed set. Several promising leads are conditional because willingness, current employment, seniority, availability timing or the funding company remains uncertain. These are not semantic-mode precision scores. No query has three fully established positives in this reviewed set, and the 0.8 target is not claimed as achieved. Degraded mode returns zero confirmed matches.

`output/evaluation/INITIAL-REVIEW.md` records the source inspection performed before the interface. `output/evaluation/results.md` and `metrics.json` contain per-query evidence and metrics. The manual review was performed by the implementation owner, not an independent reviewer.

## Issues encountered and resolved

- npm and tsx needed access to their cache/temporary directories outside the sandbox; the commands were rerun with explicit execution approval.
- The first evaluator run exposed a loader syntax error, corrected before results were generated.
- Initial source review identified missed `#OpenToWork`, excessive weight for former-employer evidence, and missing plural/synonym retrieval. Focused corrections and tests were added.
- Playwright's matching Chromium was initially absent. Installed Chrome was used successfully while the matching browser downloaded; the matching Chromium run subsequently passed.
- A test initially selected both the application alert and Next.js's hidden route announcer. The selector was scoped to the main application.
- A screenshot taken before hydration let Playwright's default caret-hiding inject an inline style, causing a hydration warning. Initial screenshots now preserve the caret; the mobile test also asserts no browser console errors. No application hydration warning was suppressed.
- Initial build tracing warned about an unrestricted dynamic filesystem path. Data access is now statically scoped to `data/network.json`, and the final build is clean.

## Not verified or not implemented

Live OpenAI inference and provider account access were verified. Exhaustive semantic quality, total cost and live timeout behavior are not established. Provider success/failure tests use explicit test doubles. No Firefox, WebKit, physical-device, screen-reader, general multi-user authorization or external reviewer sign-off is claimed. No optional introduction draft, outgoing message or external integration is implemented.

## Semantic and design checkpoint

- `npm run evaluate -- output/evaluation/semantic`: all six queries returned semantic mode using the configured gpt-4.1-mini key. Missing or conflicting facts remain unknown; a successful model call does not imply a confirmed match.
- `npm run evaluate:review -- output/evaluation/semantic`: provenance and reviewed-subset metrics generated from actual outputs. The precision target remains unclaimed; see the generated report.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3002 npm run test:browser -- tests/browser/search.spec.ts`: 6 passed after the dark-design integration.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3002 npm run test:browser -- tests/browser/design.spec.ts`: 2 passed. Geometry checked at 320, 360, 390, 500, 768, 900, 1024, 1150, 1440, 1700, 1920, 2200, 2560 and 3440 pixels; font loading, 44px member targets, hub clearance, keyboard toggles, route filtering, reduced motion and page errors checked. Six breakpoint screenshots saved.
- Desktop and mobile production screenshots were visually inspected. This is Chromium evidence, not physical-device or screen-reader evidence.

Live integration uncovered and fixed oversized-batch timeouts, rewritten quotation failures, missing citations/counts and an unsupported JSON-schema oneOf. The final adapter uses smaller bounded batches, source IDs, constrained counts and supported anyOf schemas. Failures still produce the explicit limited-search state rather than invented semantic success. No universal availability or 100% accuracy claim is made.

Final production checks after compacting result details: `npm test` passed 30/30, `npm run typecheck` passed, and `npm run build` passed. `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3002 npm run test:browser -- tests/browser/search.spec.ts tests/browser/design.spec.ts` passed 8/8 in 6.2 seconds. Semantic and local browser runs now use separate report and trace directories after a concurrent-run trace cleanup collision; that tooling failure was not represented as a product pass.

Credential handling check: `.env.local` is ignored and mode 0600. A scan compared the configured secret in memory against tracked files and `.next/static`; no occurrence was found. The secret was not printed. Provider errors now record HTTP status only, avoiding credential-bearing error text.

Final live browser command: `AVA_TEST_SEMANTIC=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 npm run test:browser -- tests/browser/semantic.spec.ts` passed **2/2 in 3.0 minutes**, exercising all six sample searches plus a fresh `designer` query against the final production build. All seven returned semantic mode; designer returned confirmed results. The six-request test took 2.8 minutes and the fresh designer test 13.2 seconds. Report: `output/verification/semantic-browser-results.json`. Outputs: `output/evaluation/semantic/results.json`, `query-1.json` through `query-6.json`, and `designer.json`. Desktop and mobile result screenshots were inspected.

Final `npm run evaluate:review -- output/evaluation/semantic` passed 464 displayed evidence checks and 67 route checks. All 15 manually reviewed positive-or-conditional leads were retrieved. Semantic output can vary between calls (including conservative unknowns); neither this provenance check nor a seven-query pass establishes universal correctness or the 0.8 precision target.

## Hosted deployment and critical follow-up

Miguel authorized deployment with strict limits and subsequently approved a $10 total AI budget. The hosted app is https://ava-delta-network.vercel.app. It adds shared-password authentication, atomic persistent Neon quotas, per-attempt budget reservation and idempotent settlement against bounded provider token-usage receipts. These are app-scoped controls, not an OpenAI account-wide billing limit.

The reported stale in-app view was refreshed and the Jonas/Berlin-angels query visibly completed in semantic mode. The hosted designer test separately reproduced `invalid_output: evidence_reference`: the model cited another candidate's field. The model output schema now uses fixed person and criterion keys with per-person citation enums, making that cross-reference unrepresentable in valid provider output. A focused regression rejects cross-person citations and missing candidate keys; the updated simulated success test also uses the keyed shape.

- `npm test`: 34 passed after auth, reservation, receipt and source-ownership regressions.
- `npm run typecheck` and `npm run build`: passed after the protected-deployment implementation.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3002 npm run test:browser -- tests/browser/design.spec.ts`: 3 passed, including default four strands and switching to the requester’s single strand.
- `node scripts/check-hosted.mjs`: passed hosted unauthenticated page/API 401 rejection, authenticated page 200, persistent concurrent-search 429, and actual Jonas semantic search.
- `AVA_TEST_HOSTED=true npm run test:browser -- tests/browser/hosted.spec.ts`: passed in 17.8 seconds after the source-ownership fix. A real authenticated browser searched designer, received semantic confirmed results, checked requester strands and mobile overflow, and captured desktop/mobile screenshots. Screenshots were inspected.

The first hosted browser failure is documented above, not counted as a pass. Credential-bearing trace capture is disabled for hosted tests. Failed/aborted verification runs and earlier immutable review packages are historical, not the current release. Verification requests consume the same persistent quotas as reviewers; counters are not reset to conceal test usage. Database idle-timeout customization was rejected by the account; the application fails closed if its quota service is unavailable.

## Final 15:55 handoff checks

- Native input selection now uses a contrasting paper background and ink foreground, a visible caret and focus outline. Keyboard range selection, replacement and select-all pass.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3002 npm run test:browser -- tests/browser/design.spec.ts tests/browser/search.spec.ts`: **10/10 passed in 6.6 seconds** on the final local production build.
- `npx tsx scripts/evaluate-hosted.ts`: **all six hosted examples returned semantic mode** with the protected production API and persistent limits.
- `npm run evaluate:review -- output/evaluation/hosted`: **506 evidence checks and 71 route checks passed**, and all 15 reviewed positive-or-conditional leads were retrieved. This does not establish the strict precision target.
- Latest `npm test`, `npm run typecheck`, and `npm run build` passed: **34 unit tests**.

The final private review archive is `output/review/final/ava-review.zip`; its manifest pins the final Git commit. Hosted access details are intentionally excluded from Git and archives.

Final deployment `dpl_Bw5dzA3Am6b4EEQnzmigfmQpGEEa` reached READY with the production alias. `AVA_TEST_HOSTED=true npm run test:browser -- tests/browser/hosted-selection.spec.ts` passed 1/1 in 3.6 seconds against that alias, verifying visible native selection, replacement and requester strand focus. Local 10-test report is preserved as `output/verification/final-local-browser-results.json`.
