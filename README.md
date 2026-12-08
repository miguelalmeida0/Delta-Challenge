# Ava Network Search

A local, evidence-led search tool for the four supplied synthetic networks. Enter a request, inspect candidate evidence and uncertainty, and compare the members who have a recorded connection.

**Two execution modes are available.** Without a key, the app runs entirely locally and labels its results “Limited search — semantic assessment unavailable.” With an explicitly enabled OpenAI key, it interprets and assesses criteria using a bounded model adapter. All six assessment queries have been exercised with live gpt-4.1-mini inference. Contract and failure tests additionally use simulated responses. See VERIFICATION.md for browser evidence and remaining limits. No confirmed matches are claimed by the local keyword fallback.

## Run locally

Requires Node.js 22.12+ and npm. The implementation was verified using Node 26.0.0. No database or external service is required for local mode.

```bash
npm ci
```

The private review ZIP includes `data/raw/` and `data/network.json`, so it is ready to run after installing dependencies. For a code-only checkout, extract the assessment ZIP you already possess and import it:

```bash
mkdir -p data/raw
unzip /path/to/delta_build_challenge_data.zip -d data/raw
npm run import
```

Alternatively, `npm run import -- /path/to/extracted-data` reads that directory. Import reads the connections and messages from all four exports, Tom’s contacts and the enrichment JSONL. Owner Profile/Positions files remain in the private source pack; member identities are fixed in the app, and owner employment is not used to invent candidate qualifications or routes.

```bash
npm run dev
```

Open **http://127.0.0.1:3000**. The server binds to loopback. Restart after importing different data: the normalized dataset and search index are cached for the process lifetime.

For a production build, stop the development server before starting on the same port:

```bash
npm run build
npm start
```

## Test both execution modes

### Local mode: no credential, no model traffic

This is the default. Type a request or select any of the six examples. Results include keyword excerpts, provisional criteria, unknowns, deterministic contradictions, source references and independently ranked routes. The fallback does not claim semantic equivalence, full criteria assessment or verified availability.

### Optional semantic mode

Only enable this if you have permission to send selected synthetic profile/contact evidence to OpenAI. Raw message bodies, phone numbers, emails and the full corpus are not sent to the model. The adapter sends the query, up to 40 retrieved candidates and their searchable profile/contact fields. Credentials remain server-side.

```bash
cp .env.example .env.local
```

Edit `.env.local` locally:

```dotenv
AVA_ENABLE_AI=true
OPENAI_API_KEY=your-own-key
OPENAI_MODEL=gpt-4.1-mini
```

Restart the app. A successful response says criteria were interpreted and assessed, and separates confirmed from partial matches. Missing credentials, provider failure, a 25-second call timeout or invalid output produce the labelled fallback. There is one interpretation call and at most fourteen assessment batches of three candidates, with four batches in flight. Strict JSON schemas constrain candidate, criterion and source IDs. Model output contains references, never generated quotations; the interface renders original source fields. Successful exact-query/requester/date responses are cached in memory for ten minutes (32 entries); failures are never cached. Responses have a token cap; each transient provider failure has at most one paid retry; failed validation still cannot produce a confirmed result. “Retry search” is an explicit user action.

Set `AVA_ENABLE_AI=false` and restart to return to local mode. The CLI evaluator also reads `.env.local`; existing process environment variables take precedence. Evaluators can save the two modes separately:

```bash
AVA_ENABLE_AI=false npm run evaluate -- output/evaluation/local
npm run evaluate -- output/evaluation/semantic
```

The second command requires semantic configuration. Check each output’s `execution.mode`; a failed model run must not be reported as semantic success. A valid citation is necessary but does not prove entailment: the model prompt, deterministic vetoes and source review all contribute, and ambiguous semantic conclusions can still require human review.

## Evaluation and recorded outputs

```bash
npm run evaluate
npm run evaluate:review
```

`output/evaluation/query-1.json` through `query-6.json` contain the actual six runs. `results.json` combines them; `results.md` contains the human-readable summary; `metrics.json` contains measured reviewed-subset coverage and strict precision. `INITIAL-REVIEW.md` records the initial results-first inspection. These private derived outputs are included in the review ZIP and excluded from Git along with the supplied dataset.

The evaluator and HTTP endpoint both use `createSearch` through `getSearch`. There is no separate evaluation search implementation or name-based answer selection. `evaluation/relevance.json` is a small manual relevance set used **only for measurement**, not retrieval or ranking. Its IDs refer to the supplied dataset, so those metrics are not meaningful for a different import.

The original output/evaluation run is degraded; output/evaluation/semantic records the successful live runs. The reviewed sets establish fewer than three fully qualified people per query; the 0.8 precision@3 target is **not claimed as achieved**. All reviewed conditional leads were retrieved, but this is not corpus-wide recall. Strict keyword precision and retrieval coverage are reported separately for each query. Conditional leads include unrecorded willingness, future availability, conflicting employment and uncertain funding-company linkage.

## Checks

```bash
npm test
npm run typecheck
npm run build
npx playwright install chromium
# With the app running in another terminal:
npm run test:browser
```

An installed Google Chrome can also be used: `PLAYWRIGHT_CHANNEL=chrome npm run test:browser`. Browser checks expect the saved local-mode six-query outputs and local mode in the running app. See `VERIFICATION.md` for the actual recorded commands, results and gaps. Provider mocks verify contracts, not live model quality.

## Module map

| Area | Responsibility |
|---|---|
| `src/domain/` | Shared contracts, examples, date precision and deterministic support vetoes |
| `src/server/ingestion/` | CSV/JSONL reading, normalized facts, provenance and diagnostics |
| `src/server/identity/` | Conservative URL and unambiguous-email reconciliation |
| `src/server/search/` | Interpretation, indexed retrieval, source signals, ordering and orchestration |
| `src/server/relationships/` | Context, reciprocity, recency and sustained-interaction route scoring |
| `src/server/ai/` | Opt-in provider adapter, structured validation and bounded calls |
| `src/features/search/` | Search form, examples, cancellation and response sequencing |
| `src/features/results/` | Fit, uncertainty, route alternatives and evidence disclosure |
| `src/components/ui/` | Shared Button, TextInput, Select, StatusBadge, Disclosure and InlineFeedback |
| `src/styles/theme.css` | Single Tailwind `@theme` definition for semantic colors, type, geometry and effects |
| `scripts/` | Thin import/evaluation entry points and integrity/relevance reporting |

Business rules do not depend on React, HTTP or model SDKs. The supplied dark Gabarito design is integrated through shared theme tokens, Tailwind utilities and src/styles/handoff.css. The domain response types are shared by the UI and evaluator. The browser receives selected results, not the normalized corpus.

## Trade-offs and limitations

- Identity precision is prioritized over aggressive merging. Reliable URL variants merge; email-only merging requires consistent identifiers and names. Names or employers alone never merge records. Consequently, separate records can share a displayed name. Warnings explain this; their evidence and relationships remain separate.
- Import preserves source values and data-row/field locators, including missing values. Malformed CSV or invalid JSON currently fails the import explicitly instead of silently losing rows; per-record quarantine is future work.
- 968 connection rows, 1,088 messages, 75 contacts and 456 profiles normalize to 603 network records and 1,035 member relationships. These are not a claim of 603 verified distinct people. There are 74 identities without a resolved profile URL and 23 future-dated profile retrievals. No freshness advantage is given to those records.
- Connection snapshots and enrichment can disagree. Conflicts are retained. Current roles, availability, willingness and funding-company linkage are not guaranteed. The evaluation date is fixed at 2026-12-08; funding date precision is preserved.
- Retrieval uses broad field matching, synonyms and plural variants, capped at 40 candidates. It is not a vector index; unusual phrasing, negation and unsupported modifiers can be missed in local mode. Its interpretation is labelled provisional. Semantic mode may improve assessment but is not a substitute for source review.
- Suitability precedes relationship strength. A direct requester connection is shown first; other routes are ranked independently. Generic greetings are discounted, exact messages are deduplicated and one-sided volume is capped. The relationship score is an internal heuristic, never a confidence percentage or a promise of an introduction.
- The direct route may have weak evidence while an alternative member has richer interaction evidence. Both are visible. Shared group membership is the assumed ability to approach another member; no extra member-to-member relationship is fabricated.
- No external people enrichment, multi-hop graph or automated outreach. The authorized hosted demo adds password authentication and persistent usage limits. The optional introduction draft was intentionally left out. This is a local assessment application, not a production-ready public service.

## Privacy and a real-data version

The brief, raw source pack, results and screenshots remain private. The authorized protected deployment includes the normalized synthetic dataset. `.env*`, `data/`, `output/` and build artifacts are ignored. Do not publish the private review ZIP, and never put a real key in a repository or submission. No message sending is implemented. Message bodies are hidden behind a separate disclosure and excluded from model input; this is a presentation boundary, not an authorization system.

A real product would require explicit per-member consent for each source and purpose, recipient access controls, separate permission for private-message processing and provider transfer, data minimization, encryption, access auditing and a clear retention period. Revocation and deletion must remove raw records, normalized facts, indexes, caches, exports and derived relationship features, and recompute shared identities without retaining a revoked member’s evidence. Private messages should be summarized or redacted where possible and disclosed only to authorized users. Retention and deletion should be enforceable, not just documented.

Next priorities: independent review of the labelled relevance set, broader semantic-quality evaluation, clearer conflict resolution and record-link suggestions requiring human confirmation. Submission and screen recording remain Miguel’s responsibility. A protected Vercel deployment was explicitly authorized after the local assessment checkpoint; source is delivered on the GitHub test branch. No outreach was performed.

## Design handoff integration

The supplied Ava handoff contributes the dark ink/paper palette, local Gabarito fonts, four member colours, seeded synthetic portraits, responsive flow diagram, line-based result groups and reduced-motion behavior. No portraits are scraped. Member selection recomputes reach from the actual relationship union and filters routes among returned candidates; this is a display filter, not an access-control boundary or a new retrieval pass.

The prototype hardcodes 528 people. This implementation displays 603 normalized network records, including conservative unresolved identities; counts are not independently verified unique humans. The prototype's fixed relationship claims are replaced by actual evidence. Invite and sending controls are omitted because neither functionality is in the approved implementation. Criteria, limitations and original evidence remain available in each result's disclosure. The prototype's 66 tests are not claimed as application verification; the integrated app has its own browser checks against real data.

Live UI verification (requires configured key and an AI-enabled server):

```bash
AVA_TEST_SEMANTIC=true PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 npm run test:browser -- tests/browser/semantic.spec.ts
```

This records the six actual HTTP outputs in output/evaluation/semantic and tests a seventh, fresh designer query. Local regression and design checks should target a server started with AVA_ENABLE_AI=false.

## Hosted Delta demo

URL: https://ava-delta-network.vercel.app. Login username is `delta`; Miguel holds the generated password in an ignored local access file. Never put it or the OpenAI key in the repository. All pages and API search requests are password-gated; public font and framework assets contain no assessment data. A real team product would require per-user accounts, not this shared demo password.

The hosted application uses a private Neon Postgres row containing counters only. Atomic SQL enforces **20 admitted searches per Berlin calendar day, 50 lifetime, one concurrent search, and expiry seven days after provisioning**. Each lease lasts at most five minutes and uses a unique ID so an old completion cannot release a newer lease. Failed searches consume admission quota. Budget and quota storage errors fail closed. Local mode does not require the database.

Before every provider attempt, including the single permitted transient retry, the database reserves a conservative cost allowance. The sum of settled charges and in-flight reservations cannot exceed **$10 total**. Unused allowance is released only against validated provider token-usage receipts, exactly once; failed or missing receipts retain their full reservation. The allowance charges $1 per million serialized input bytes plus framing headroom and $4 per million maximum output tokens; these exceed the verified GPT-4.1-mini input/output rates of $0.40/$1.60 per million tokens ([OpenAI model pricing](https://developers.openai.com/api/docs/models/gpt-4.1-mini)). Only that model is permitted in hosted mode. This is an application-scoped reservation cap, not an OpenAI account-wide billing setting, and excludes hosting/database charges. The conservative budget may stop the demo before the search-count limits.

Each request is limited to 600 query characters, 40 retrieved candidates, 12 criteria, 3 candidates per assessment batch, 4 model calls in flight, 25 seconds per provider attempt, at most one transient retry, and 4,000 output tokens per attempt. Source IDs are constrained per person and criterion to prevent cross-person references. Source ownership and deterministic vetoes are still validated after generation.

Host setup requires sensitive environment variables `OPENAI_API_KEY`, `AVA_DEMO_PASSWORD`, and `DATABASE_URL`, plus `AVA_ENABLE_AI=true`, `AVA_DEMO_MODE=true`, and `OPENAI_MODEL=gpt-4.1-mini`. Initialize the private database with `scripts/demo-schema.sql`. The deployment assembles a compressed private dataset transport using `scripts/prepare-deployment-data.mjs`; neither data nor credentials are committed. The deploy build command is `node scripts/prepare-deployment-data.mjs && npm run build`. Vercel function duration is 300 seconds, within the documented [Fluid Compute limit](https://vercel.com/docs/functions/configuring-functions/duration).

Requester selection now focuses the graph on that member's strand. The initial view shows all four strands. Network inclusion controls remain separate from requester identity; selecting a requester changes the introduction perspective, not which profiles can match.
