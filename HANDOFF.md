# Review handoff for Miguel and Agent 03

The approved specification remains at commit `c2832fb`; implementation is on `test`. The implementation owner alone modifies the working tree. This handoff does not authorize another agent to edit it.

## What to review

The primary path works locally: requester selection → request or example → ranked semantic matches and partial leads → criterion uncertainty/contradictions → recommended and alternative routes → source evidence. All six local results exist in `output/evaluation/`; live semantic results are in `output/evaluation/semantic/`. Responsive Tailwind components and theme tokens are in place. The semantic adapter is enabled in Miguel’s local preview and all six examples have completed live inference.

Semantic inference is live; missing and conflicting source facts still prevent confirmed matches for some requests. Do not claim universal accuracy or that the precision target was reached. Delta can test local mode immediately, and semantic mode with its own authorized key using README instructions.

## Stable review copy

`output/review/final/ava-review.zip` is a private local review package containing application code, lockfile, spec, README, verification record, raw/normalized synthetic data and the six outputs. It excludes credentials, Git metadata, dependencies, build artifacts and unrelated design-direction work. `output/review/final/manifest.json` identifies the implementation commit and file hashes.

Miguel can pass the local snapshot to Agent 03. Review in an isolated extracted directory; do not modify the implementation working tree. The protected deployment is live; final source is committed on the GitHub test branch. No email or outreach was performed.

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

## Updated design

The latest snapshot integrates Miguel’s ava-handoff.zip layout with live data. Network selection filters displayed routes and recalculates reach. Fonts and synthetic portraits are local. Source evidence, uncertainty and direct/alternative routes remain accessible. The current preview is http://127.0.0.1:3001; local fallback is on port 3002. The initial review archive is preserved separately.

Final validation: 34 unit tests, 10 local browser/design checks and 2 local live semantic browser checks passed. The two live checks cover all six assessment requests plus designer. Production build and typecheck passed. See VERIFICATION.md and output/verification/semantic-browser-results.json for exact evidence. The credential is excluded; the hosted demo uses the authorized server key, while local semantic mode requires a reviewer-owned key.

## Authorized hosted release

Miguel subsequently requested deployment with strict limits. The hosted demo is https://ava-delta-network.vercel.app and uses the `delta` username plus a password kept in `output/deployment/access.txt` locally. That file is intentionally excluded from Git and review archives. Share credentials privately with Delta. The OpenAI key remains a sensitive server environment variable.

The app has 20/day and 50-total admission caps, a $10 lifetime conservative AI reservation cap, one concurrent search, and a seven-day expiry. The budget can be reached before the count caps. No counter is reset by a function restart. Provider/DB failure cannot bypass the limits. This is a shared-password assessment demo, not general multi-user authorization.
