import test from 'node:test';
import assert from 'node:assert/strict';
import { createSearch } from '../src/server/search/search';
import { buildIndex, retrieve } from '../src/server/search/retrieve';
import { interpret } from '../src/server/search/interpret';
import { batchOutputSchema, validateAssessments } from '../src/server/ai/assessment';
import { ModelError, type JsonModel } from '../src/server/ai/provider';
import { REFERENCE_DATE } from '../src/domain/network';
import { normalize } from '../src/server/ingestion/normalize';
import { fixtureNetwork, record } from './fixtures';
const request = { query: 'Senior backend engineers with Python and Postgres open to a new role', requesterId: 'lerato' as const, referenceDate: REFERENCE_DATE };
test('missing model explicitly degrades and never confirms keywords', async () => {
  const r = await createSearch(fixtureNetwork())(request);
  assert.equal(r.execution.mode, 'degraded'); assert.equal(r.confirmed.length, 0);
  assert.equal(r.partial.length, 1); assert.ok(r.partial[0].assessments.every(a => a.status !== 'supported'));
  assert.ok(r.partial[0].routes[0].direct);
});
test('unknown words return empty results rather than invented people', async () => {
  const r = await createSearch(fixtureNetwork())({ ...request, query: 'Quantum archaeologists from Neptune' });
  assert.equal(r.partial.length, 0);
});
test('enrichment-only people do not gain an introduction route', async () => {
  const n = normalize([record({ kind: 'profile', memberId: undefined, fields: { headline: 'Python engineer' } })]);
  const r = await createSearch(n)({ ...request, query: 'Python engineer' }); assert.equal(r.partial.length, 0);
});
test('model timeout and invalid JSON are visibly degraded', async () => {
  for (const reason of ['timeout', 'invalid_output'] as const) {
    const model: JsonModel = { name: 'test-double', complete: async () => { throw new ModelError(reason); } };
    const r = await createSearch(fixtureNetwork(), model)(request);
    assert.equal(r.execution.mode, 'degraded'); if (r.execution.mode === 'degraded') assert.equal(r.execution.reason, reason);
  }
});
test('invalid model evidence references and fabricated quotations are rejected', () => {
  const criteria = interpret('Python'); const candidates = retrieve(buildIndex(fixtureNetwork()), 'Python', criteria, REFERENCE_DATE);
  for (const citation of [{ evidenceId: 'invented' }, { evidenceId: candidates[0].facts[0].id, quote: 'invented quotation' }]) {
    assert.throws(() => validateAssessments({ candidates: [{ personId: candidates[0].person.id, assessments: [{ criterionId: 'python', status: 'supported', citations: [citation], caveat: '' }] }] }, candidates, criteria), ModelError);
  }
});
test('valid model adapter contract produces separate semantic results (simulated)', async () => {
  const model: JsonModel = { name: 'test-double', complete: async (_instruction, input) => {
    const data = input as { baseCriteria?: unknown; candidates?: { personId: string; facts: { evidenceId: string; text: string }[] }[] };
    if (data.baseCriteria) return { criteria: data.baseCriteria };
    return { candidates: Object.fromEntries(data.candidates!.map(c => [c.personId, {assessments: {python: {status: 'supported', citations: [{ evidenceId: c.facts.find(e => e.text === 'Python')!.evidenceId }], caveat: '' }}}])) };
  } };
  const r = await createSearch(fixtureNetwork(), model)({ ...request, query: 'Python' });
  assert.equal(r.execution.mode, 'semantic'); assert.equal(r.confirmed.length, 1);
});
test('paraphrases retrieve through the same pipeline', async () => {
  const r = await createSearch(fixtureNetwork())({ ...request, query: 'Find experienced back-end talent using PostgreSQL and Python' });
  assert.equal(r.partial.length, 1); assert.ok(r.criteria.some(c => c.id === 'postgres'));
});
test('plural queries and model synonym criteria do not discard matching evidence', async () => {
  const r = await createSearch(fixtureNetwork())({ ...request, query: 'Engineers' });
  assert.equal(r.partial.length, 1);
  const criteria = [{ id: 'database', label: 'Database skill', required: true, terms: ['postgres'] }];
  assert.equal(retrieve(buildIndex(fixtureNetwork()), 'relational storage', criteria, REFERENCE_DATE).length, 1);
});
test('explicit exclusions cannot be treated as supported matches', async () => {
  const r = await createSearch(fixtureNetwork())({ ...request, query: 'Python engineer without Postgres' });
  assert.ok(r.criteria.some(c => c.id === 'exclude-postgres'));
  assert.ok(r.partial.every(c => c.assessments.some(a => a.criterionId === 'exclude-postgres' && a.status === 'contradicted')));
});

test('provider schema prevents cross-person citations and missing candidate keys',()=>{
 const criteria=interpret('Python');const first=retrieve(buildIndex(fixtureNetwork()),'Python',criteria,REFERENCE_DATE)[0];
 const second={...first,person:{...first.person,id:'second'},facts:[{...first.facts[0],id:'second-only',personId:'second'}]};
 const decision=(id:string)=>({status:'supported',citations:[{evidenceId:id}],caveat:''});
 const schema=batchOutputSchema([first,second],criteria);
 const valid={candidates:{[first.person.id]:{assessments:{python:decision(first.facts[0].id)}},second:{assessments:{python:decision('second-only')}}}};
 assert.equal(schema.safeParse(valid).success,true);
 valid.candidates[first.person.id].assessments.python.citations[0].evidenceId='second-only';assert.equal(schema.safeParse(valid).success,false);
 assert.equal(schema.safeParse({candidates:{second:valid.candidates.second}}).success,false);
});
