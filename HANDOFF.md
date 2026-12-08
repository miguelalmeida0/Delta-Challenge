# Review handoff for Miguel and Agent 03

The approved specification remains at commit `c2832fb`; implementation is on `test`. The implementation owner alone modifies the working tree. This handoff does not authorize another agent to edit it.

## What to review

The primary path works locally: requester selection → request or example → ranked keyword leads → criterion uncertainty/contradictions → recommended and alternative routes → source evidence. All six results exist in `output/evaluation/`. Responsive Tailwind components and theme tokens are in place. The optional semantic adapter is implemented, opt-in and not live-verified.

The important limitation is semantic capability: the recorded application run is deliberately degraded, with no confirmed matches. Do not present the saved output as an AI-assessed success or claim the precision target was reached. Delta can test local mode immediately, and semantic mode with its own authorized key using README instructions.

## Stable review copy

`output/review/ava-review.zip` is a private local review package containing application code, lockfile, spec, README, verification record, raw/normalized synthetic data and the six outputs. It excludes credentials, Git metadata, dependencies, build artifacts and unrelated design-direction work. `output/review/manifest.json` identifies the implementation commit and file hashes.

Miguel can pass the local snapshot to Agent 03. Review in an isolated extracted directory; do not modify the implementation working tree. No email, push, upload, publication or deployment has been performed.

```bash
npm ci
npm test
npm run typecheck
npm run evaluate
npm run evaluate:review
npm run build
npm start -- --port 3002
```

Use a different local port from the implementation preview. Browser verification can target it:

```bash
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3002 npm run test:browser
```

## Priority independent checks

1. Review whether source citations actually support the associated claim; especially the distinction between B2B software and SaaS, zero-start sales scaling, future availability, and company-specific seed events.
2. Confirm that conflicting current-employer records never become a confident current-employment conclusion. Review the model vetoes as well as local signals.
3. Check unresolved same-name contacts. Ensure neither relationship context nor qualifications migrate across identities without a reliable identifier.
4. Inspect the introduction recommendation and alternatives: direct requester paths, reciprocity, explicit context, generic messages, duplicates and one-sided volume.
5. Exercise invalid provider output and an authorized live model if available. Confirm that malformed IDs/quotes, missing criteria, errors and timeouts cannot masquerade as semantic success.
6. Recheck the real browser flows and review the manual relevance set. It is intentionally small and conservative; it is not an exhaustive answer key.

Send reproducible critical/high findings to Miguel with the query, requester, expected/observed behaviour, source locator and affected code. Low-impact cosmetic polish is deferred. Miguel owns scope and architecture disputes, final approval, submission and recording.

## Key boundaries

`src/server/search/search.ts` is the shared orchestration entry point; `retrieve.ts` and `rank.ts` own retrieval/order. Identity and route logic are independent. `src/domain/criterion-guards.ts` can veto model support but cannot promote keywords to semantic support. HTTP and CLI entry points remain thin. `src/styles/theme.css` is the sole theme definition; the six reusable primitives consume semantic utilities and centralized variants.
