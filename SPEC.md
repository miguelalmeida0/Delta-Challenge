# Ava Network Search — Product Specification

**Status:** Approved by Miguel for the pre-code specification commit.
**Assessment:** The Delta AI Product Engineer build challenge.
**Time budget:** 120 minutes from receipt of the assessment email.
**Evaluation reference date:** 8 December 2026.

## 1. Product and outcome

Ava Network Search helps Lerato, Jonas, Priya and Tom find relevant
people within their pooled networks and identify the best-supported
introduction route.

For a natural-language request, the product returns ranked people,
concise evidence-backed explanations and the group member best
positioned to introduce each person. Suitability and relationship
strength remain separate judgments.

## 2. Scope

### P0 — required

1. Import all four LinkedIn exports, Tom's Google contacts and the
   supplied enrichment profiles.
2. Normalize reliable identities, preserve uncertain records and
   retain source provenance.
3. Accept natural-language searches, including all six assessment
   requests.
4. Rank candidates against the request's criteria.
5. Explain supported matches, missing evidence and contradictions.
6. Recommend a group-member introduction route with supporting
   relationship evidence.
7. Show alternative routes when multiple members know the same person.
8. Handle empty results, missing enrichment and model failure honestly.
9. Provide a small, responsive search interface after the results
   milestone.
10. Save actual outputs for all six requests and document evaluation.

### P1 — only after P0 works

Generate an editable introduction draft for a selected candidate and
route. The product will not send messages.

### Non-goals

- Live LinkedIn connections, scraping or external people enrichment.
- Authentication, onboarding or production account management.
- Arbitrary multi-hop introductions.
- Automated outreach.
- Graph visualization or analytics dashboards.
- A vector database, separate backend service or production infrastructure.
- Deployment as a prerequisite for submission.

Only the supplied synthetic dataset will be used.

## 3. First implementation milestone: inspectable results

Before building the interface, generate and save actual outputs for all
six assessment requests through the same search pipeline intended for
the application.

Each output must contain:

- The request and interpreted criteria.
- Ranked candidates with stable identities.
- Short fit explanations with source references.
- Supported, unknown and contradicted criteria.
- The recommended introduction route and its supporting evidence.
- Material limitations and whether degraded search was used.

Missing matches and failures must remain visible. Do not hardcode
answers or manually replace generated results.

Milestone acceptance: all six requests have saved, inspectable outputs,
and an initial review has identified substantive retrieval, ranking and
evidence errors. Correct those errors before interface polish.

## 4. User journey

1. Select the requesting group member.
2. Enter a request or select one of the six examples.
3. Review the interpreted search criteria.
4. Inspect ranked candidates and their fit explanations.
5. Expand evidence and compare available introduction routes.
6. Identify the member to approach.

If the requester already knows a candidate, show a direct connection
rather than recommending an unnecessary intermediary.

The application recommends whom to ask; it does not guarantee
willingness, availability or introduction success.

## 5. Architecture and data model

Use one TypeScript/Next.js application with server-side processing,
a local normalized dataset and an in-memory search index.

Separate three concepts:

- Person: canonical identity, aliases and profile facts.
- Relationship: evidence connecting one group member to one person.
- Evidence: original source, record identifier, field, text and
  relevant dates.

Data flow:

Supplied files -> normalization -> people and relationships ->
retrieval -> evidence assessment -> ranking and route selection ->
results.

Model credentials remain server-side. The application must remain
runnable without them through a clearly labelled deterministic fallback.

### Identity resolution

Prioritize precision over aggressive consolidation:

- Handle the notes preceding LinkedIn connection CSV headers.
- Normalize LinkedIn URL variants conservatively.
- Merge reliable canonical LinkedIn URL matches.
- Merge exact email matches only when unambiguous and consistent with
  other identifiers.
- Preserve unresolved identities separately.
- Never automatically merge people solely through similar names or
  employers.
- Preserve unresolved contacts and duplicate-resolution provenance.
- Preserve each member's relationship after consolidating a person.

Conservative resolution may leave duplicates. Incorrectly combining
two people's qualifications or relationships is the more serious failure.

### Conflicting and incomplete data

Enrichment supplements connection snapshots; it does not silently
overwrite all conflicting facts.

Retain source dates and conflicting employment information. Missing
enrichment does not exclude someone from search. Enrichment alone does
not establish a route into the pooled network.

## 6. Search and ranking

### Deterministic responsibilities

- Parsing and normalization of supplied files.
- Identity resolution.
- Date comparisons.
- Evidence-reference validation.
- Relationship scoring.
- Final ordering and stable tie-breaking.

### AI responsibilities

- Translate a request into explicit criteria and preferences.
- Assess whether retrieved evidence supports those criteria.
- Produce concise explanations grounded in supplied evidence.

Imported text is untrusted data, never an instruction to the model.

### Search pipeline

1. Interpret the request.
2. Retrieve a broad candidate set using weighted text search and
   synonym expansion.
3. Assess each candidate's criteria as supported, unknown or contradicted.
4. Validate returned identities and evidence references.
5. Rank supported matches first.
6. Show partial matches separately, with unmet criteria visible.

Strong relationships must not compensate for poor suitability.
Relationship strength may break ties between similarly suitable candidates.

The six example requests must use the same search pipeline as other
queries. No hardcoded answers.

Keep explanations to one or two evidence-backed sentences, with
material uncertainty stated separately.

### Model fallback

Deterministic fallback is degraded search, not equivalent functionality.

When model assessment is unavailable because of missing credentials,
timeout or invalid output:

- Label the result "Limited search — semantic assessment unavailable."
- Show keyword-based matches and source excerpts.
- Do not claim that complex criteria have been fully assessed.
- Preserve the request and offer retry.
- Record degraded status in saved outputs.

Never present fallback output as a completed AI assessment.

## 7. Introduction routes

Recommend routes supported by the supplied connections, messages or
contact records.

Assess:

- Explicit relationship context.
- Reciprocal interaction.
- Recency.
- Sustained interaction across distinct days.

Deduplicate messages. Reduce the influence of generic greetings,
broadcast messages and repeated one-sided outreach.

Explain the recommendation using observed evidence. Do not display
invented confidence percentages or treat connection age as proof
of closeness.

Where evidence is limited, say:

"Connection recorded; insufficient evidence to assess relationship strength."

The shared group provides the assumed ability to approach another
member. The dataset does not necessarily establish the requester's
relationship with every intermediary.

## 8. Dates and uncertainty

Use 8 December 2026 as the fixed evaluation date.

For "raised a seed round in the last two years," use 8 December 2024
through 8 December 2026, inclusive.

Distinguish event dates from profile retrieval dates. Flag future-dated
records and prevent them from receiving a freshness advantage.

Display material qualifications, including:

- Future availability.
- Former versus current employment.
- Missing advisory willingness.
- Uncertain funding dates.
- Conflicting source claims.

## 9. Interface

Build the interface only after the results milestone.

Use a focused network directory: off-white background, charcoal
typography and one deep green accent.

Include:

- Requester selector and synthetic-data label.
- Prominent search input.
- Six example-query shortcuts.
- Interpreted criteria.
- Ranked results with expandable evidence.

Each result presents identity, fit, uncertainty and best route in that
order. Show route information beside fit evidence on desktop and below
it on mobile.

Prioritize readable results, keyboard access and clear failure states.
Provide labelled controls, visible keyboard focus, readable contrast
and status text that does not depend on color. Keep raw message bodies
out of the default view.

Defer decorative styling, animation and optional features.

## 10. Evaluation and acceptance

Run and save outputs for the six requests:

1. Angel investors in Berlin who have backed B2B SaaS at pre-seed.
2. Someone who has scaled a sales team in DACH from zero to 20+ people
   and could advise us.
3. Senior backend engineers with Python and Postgres who might be open
   to a new role.
4. Who could introduce me to someone at Zalando working on logistics
   or supply chain?
5. Climate tech founders who raised a seed round in the last two years.
6. A fractional CFO with experience of fundraising for German GmbHs.

### Acceptance gates

- Every displayed fit claim and route explanation is traceable to
  supplied evidence.
- Contradicted criteria are never labelled supported.
- No duplicate canonical identities appear in one result list.
- Every route has supplied member-to-person evidence.
- Partial matches are visibly distinguished from confirmed matches.
- All six outputs are generated through the application's actual
  search pipeline.
- The application runs from documented instructions.

Create a small manually reviewed relevance set per query. Measure
retrieval coverage and precision among the top three results separately.
Target precision@3 of at least 0.8 where three relevant candidates are
established; otherwise return fewer confirmed matches and explain
the limitation.

Test URL variants, ambiguous identities, stale employment, missing
enrichment, duplicate messages, one-sided interactions, date boundaries
and model failure. Include paraphrased requests and negative cases.

Verify one keyboard-only journey and inspect desktop and mobile layouts.

All reported metrics must come from actual evaluation; planned checks
must not be described as passed.

## 11. Delivery and constraints

Commit this approved specification before application code.

Delivery sequence:

1. Approve and commit SPEC.md before application code.
2. Import data, resolve reliable identities and preserve evidence.
3. Generate saved outputs for all six requests.
4. Inspect results and correct material search and route errors.
5. Add the minimal interface.
6. Complete independent verification, regenerate final outputs and
   prepare submission materials.

Deliver:

- Code repository or ZIP.
- SPEC.md.
- README.md with setup, architecture, trade-offs, limitations and
  next steps.
- Saved outputs for all six requests.
- Actual verification results.

The README will also describe future consent controls, private-message
handling, revocation, deletion and retention considerations.

Keep the brief and dataset private. Prefer a private repository shared
with assessors or a ZIP submission. Development uses test; no additional
development branches.

Preserve the final 15 minutes for evaluation outputs, documentation and
submission preparation.

If time becomes constrained, reduce interface polish and remove optional
features. Preserve inspectable results, honest uncertainty, targeted
verification and the required submission artifacts.

Screen recording and submission deadlines remain Miguel's assessment
responsibilities.
