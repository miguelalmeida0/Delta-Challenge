import test from 'node:test';
import assert from 'node:assert/strict';
import { dateRange, seedDate, withinWindow } from '../src/domain/date-window';
import { signal } from '../src/server/search/evidence-signals';
import { interpret } from '../src/server/search/interpret';
import { normalize } from '../src/server/ingestion/normalize';
import { scoreRelationship, routesFor } from '../src/server/relationships/routes';
import { record, fixtureNetwork } from './fixtures';
import { supportVeto } from '../src/domain/criterion-guards';
test('date boundaries inclusive and year precision is preserved', () => {
  for (const date of ['2024-12-08', '2026-12-08', '2025']) assert.equal(withinWindow(dateRange(date)!, '2024-12-08', '2026-12-08'), 'supported');
  assert.equal(withinWindow(dateRange('2024')!, '2024-12-08', '2026-12-08'), 'unknown');
  assert.equal(withinWindow(dateRange('2026')!, '2024-12-08', '2026-12-08'), 'unknown');
  assert.equal(withinWindow(dateRange('2024-12-07')!, '2024-12-08', '2026-12-08'), 'contradicted');
  assert.equal(withinWindow(dateRange('2026-12-09')!, '2024-12-08', '2026-12-08'), 'contradicted');
  assert.equal(dateRange('2025-02-31'), null);
});
test('seed dates use the funding event rather than Series A or fetched_at', () => {
  assert.deepEqual(seedDate('Raised our seed in 2021 and Series A in 2023.'), dateRange('2021'));
  assert.deepEqual(seedDate('Closed our seed round in March 2026.'), dateRange('2026-03'));
  assert.equal(seedDate('Fetched at 2026-11-01; seed date unknown'), null);
  assert.equal(seedDate('Raised pre-seed in 2025'), null);
});
function assess(query: string, fields: Record<string, unknown>, id: string) {
  const n = normalize([record({ kind: 'profile', fields })]);
  return signal(interpret(query).find(c => c.id === id)!, Object.values(n.evidence), n.people[0], '2026-12-08');
}
test('3 to 40 cannot be presented as zero-to-20', () => {
  assert.equal(assess('sales team from zero to 20', { about: 'Grew sales from 3 to 40' }, 'growth').status, 'contradicted');
});
test('former and ended employment cannot satisfy current employer', () => {
  assert.equal(assess('someone at Zalando', { headline: 'Head of Operations | ex-Zalando' }, 'employer').status, 'contradicted');
  assert.equal(assess('someone at Zalando', { experience: [{ company: 'Zalando', title: 'Manager', end: '2024' }] }, 'employer').status, 'contradicted');
});
test('future availability and stale funding receive explicit caveats', () => {
  assert.match(assess('open to a new role', { about: 'Open to new opportunities from Q1 2027.' }, 'availability').caveat, /Only future availability/);
  assert.equal(assess('raised seed in the last two years', { about: 'Raised our seed in 2021.' }, 'recent').status, 'contradicted');
});
test('one-sided volume and duplicate messages cannot create strong routes', () => {
  const n = normalize([record(), ...Array.from({ length: 60 }, (_, i) => record({ key: `m:${i}`, kind: 'message', fields: { CONTENT: 'Please reply about this opportunity' }, direction: 'out', date: `2026-11-${String(i % 28 + 1).padStart(2, '0')}T10:00:00Z` }))]);
  const score = scoreRelationship(n.relationships[0], n, '2026-12-08');
  assert.equal(score.strength, 'limited'); assert.ok(score.score <= 2);
});
test('generic reciprocal greetings do not imply strong ties; future interactions are ignored', () => {
  const n = normalize([record(), record({ key: 'm1', kind: 'message', fields: { CONTENT: 'Happy birthday!' }, direction: 'in', date: '2026-11-01T10:00:00Z' }),
    record({ key: 'm2', kind: 'message', fields: { CONTENT: 'Thanks for connecting!' }, direction: 'out', date: '2026-11-02T10:00:00Z' }),
    record({ key: 'm3', kind: 'message', fields: { CONTENT: 'We have worked together for years' }, direction: 'in', date: '2027-01-02T10:00:00Z' })]);
  assert.equal(scoreRelationship(n.relationships[0], n, '2026-12-08').score, 0);
});
test('requester direct connection comes first and all routes carry evidence', () => {
  const n = fixtureNetwork(); const routes = routesFor(n.people[0].id, 'tom', n, '2026-12-08');
  assert.equal(routes[0].memberId, 'tom'); assert.ok(routes.every(r => r.evidenceIds.length > 0));
});
test('valid citations cannot turn missing dates, non-SaaS software, or tax work into full support', () => {
  for (const [query, id, text] of [
    ['seed in the last two years', 'recent', 'Raised a seed round. Retrieved in 2026.'],
    ['B2B SaaS', 'b2b', 'I invest in B2B software companies.'],
    ['German GmbHs', 'gmbh', 'Tax adviser for German GmbHs.'],
    ['sales from zero to 20', 'growth', 'Built a team from 3 to 40.'],
  ]) {
    const n = normalize([record({ kind: 'profile', fields: { about: text } })]);
    assert.ok(supportVeto(interpret(query).find(c => c.id === id)!, Object.values(n.evidence), '2026-12-08'));
  }
});
