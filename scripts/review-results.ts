import { readFile, writeFile } from 'node:fs/promises';
import type { SearchResponse } from '../src/domain/search';
import { loadNetwork } from '../src/server/search/load';
interface Review { query: number; positives: string[]; conditional: string[]; negatives: string[]; note: string }
async function main() {
  const directory = process.argv[2] || 'output/evaluation';
  const results: SearchResponse[] = JSON.parse(await readFile(`${directory}/results.json`, 'utf8'));
  const reviews: Review[] = JSON.parse(await readFile('evaluation/relevance.json', 'utf8'));
  const network = await loadNetwork(); let evidenceChecks = 0, routeChecks = 0;
  const allLimited = results.every(r => r.execution.mode === 'degraded');
  const metrics = results.map((r, i) => {
    const review = reviews[i]; const candidates = [...r.confirmed, ...r.partial];
    if (new Set(candidates.map(c => c.person.id)).size !== candidates.length) throw new Error('Duplicate canonical identity');
    for (const candidate of candidates) {
      for (const e of candidate.evidence) {
        if (network.evidence[e.id]?.personId !== candidate.person.id || JSON.stringify(network.evidence[e.id]) !== JSON.stringify(e)) throw new Error('Evidence mismatch');
        evidenceChecks++;
      }
      for (const a of candidate.assessments) for (const id of a.evidenceIds) {
        if (!candidate.evidence.some(e => e.id === id)) throw new Error('Unresolved criterion evidence');
      }
      for (const route of candidate.routes) {
        const relationship = network.relationships.find(x => x.personId === candidate.person.id && x.memberId === route.memberId);
        if (!relationship || !route.evidenceIds.length || route.evidenceIds.some(id => ![...relationship.evidenceIds, ...relationship.contextIds].includes(id))) throw new Error('Unbacked route');
        routeChecks++;
      }
    }
    const top3 = candidates.slice(0, 3).map(c => c.person.id);
    const hits = review.positives.filter(id => top3.includes(id)).length;
    const reviewable = [...review.positives, ...review.conditional];
    return { query: i + 1, mode: r.execution.mode, top3: candidates.slice(0, 3).map(c => c.person.name),
      strictRelevantAt3: hits, strictPrecisionAt3: top3.length === 3 ? hits / 3 : null,
      fullyRelevantEstablished: review.positives.length, reviewedLeads: reviewable.length,
      reviewedLeadRetrievalCoverage: reviewable.length ? reviewable.filter(id => r.metadata.retrievedIds.includes(id)).length / reviewable.length : null,
      confirmedReturned: r.confirmed.length, precisionTargetEstablished: review.positives.length >= 3, note: review.note };
  });
  await writeFile(`${directory}/metrics.json`, JSON.stringify({ scope: 'Manually reviewed subset only; conditional leads are not strict positives. No corpus-wide recall claim.', metrics, evidenceChecks, routeChecks }, null, 2));
  const lines = ['# Six request outputs and evaluation', '', `Generated from the shared application search service. Reference date: 2026-12-08.`, '',
    allLimited ? 'No live semantic assessment was available for this recorded limited-search run. Keyword precision is not semantic precision. Zero confirmed matches are claimed in degraded mode.' : 'Execution modes are recorded per query below. Inspect any degraded runs separately from semantic results; provenance validation does not establish semantic accuracy.', '',
    '| Request | Mode | Strict relevant / top 3 | Reviewed lead retrieval coverage | Confirmed |', '|---|---|---|---|---|',
    ...metrics.map(m => `| ${m.query} | ${m.mode} | ${m.strictRelevantAt3}/3 | ${m.reviewedLeadRetrievalCoverage === null ? 'N/A' : `${m.reviewedLeadRetrievalCoverage * 100}% of ${m.reviewedLeads} reviewed leads`} | ${m.confirmedReturned} |`), '',
    'The reviewed sets do not establish three fully relevant candidates per request. The 0.8 precision target is not claimed as achieved. Conditional candidates require human verification. Coverage measures only the small reviewed set, not the corpus.', '',
    ...metrics.flatMap(m => [`## Request ${m.query}`, '', `Top returned candidates: ${m.top3.join(', ')}.`, '', m.note, '', `Full output: query-${m.query}.json.`, '']),
    `Integrity validation: ${evidenceChecks} displayed evidence objects matched normalized sources; ${routeChecks} routes had member-to-person evidence. These checks verify provenance, not semantic entailment.`, ''];
  await writeFile(`${directory}/results.md`, lines.join('\n'));
  console.log(JSON.stringify({ metrics, evidenceChecks, routeChecks }, null, 2));
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
