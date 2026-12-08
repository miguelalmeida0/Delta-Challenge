# Verification record — 8 December 2026

This records observed execution, not planned checks. The fixed search reference date is 2026-12-08. All recorded six-query outputs use labelled limited search because no authorized provider credential was configured. No dataset was sent to a model provider.

## Commands and outcomes

| Command | Observed outcome |
|---|---|
| `npm install next@latest react@latest react-dom@latest csv-parse zod` plus development dependencies | Installed; npm reported 0 vulnerabilities at installation. Exact versions are locked. |
| `npm run import` | Passed: 968 connection rows, 1,088 messages, 75 contacts, 456 enrichment profiles; 603 network records, 1,035 relationships, 74 unresolved profile URLs, 23 future retrieval dates. No exact duplicate messages in this supplied pack. |
| `npm run evaluate` | Generated all six JSON files and combined results through the application's shared service. All six explicitly degraded. |
| `npm run evaluate:review` | Passed integrity checks on 441 displayed evidence objects and 56 routes. All 15 manually reviewed positive-or-conditional leads were retrieved; this is a small reviewed subset, not corpus recall. |
| `npm test` | **28 passed, 0 failed.** Includes identity ambiguity, CSV quoting, missing enrichment, message duplication, future dates, fixed date boundaries, one-sided interactions, model failure, citation validation, source-based vetoes, paraphrases, plural/synonym retrieval and exclusions. |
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

Live OpenAI inference, semantic quality or cost, provider account access and live timeout behaviour are unverified. Provider success/failure tests use explicit test doubles. No Firefox, WebKit, physical-device, screen-reader, multi-user authorization, public deployment or external reviewer sign-off is claimed. No optional introduction draft, outgoing message or external integration is implemented.
