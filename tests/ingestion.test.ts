import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../src/server/ingestion/readers';
import { normalizeLinkedIn, resolveIdentities } from '../src/server/identity/resolve';
import { normalize } from '../src/server/ingestion/normalize';
import { fixtureNetwork, record, url } from './fixtures';
test('CSV notes, quoted commas and multiline content survive', () => {
  const rows = parseCsv('Notes:\n"Not a header"\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nA,B,https://linkedin.com/in/a,,"Company, Inc","Line one\nLine two",1 Jan 2026');
  assert.equal(rows[0].Company, 'Company, Inc'); assert.equal(rows[0].Position, 'Line one\nLine two');
});
test('URL variants resolve; non-LinkedIn and deleted identities do not', () => {
  for (const value of ['HTTPS://WWW.LINKEDIN.COM/in/Example-Engineer/?trk=export', 'https://de.linkedin.com/in/example-engineer', 'linkedin.com/in/example-engineer']) assert.equal(normalizeLinkedIn(value), url);
  assert.equal(normalizeLinkedIn('https://linkedin.com.evil.example/in/a'), null);
  assert.equal(normalizeLinkedIn('https://www.linkedin.com/in/deleted'), null);
  assert.equal(normalizeLinkedIn('javascript:alert(1)'), null);
});
test('URL merge preserves independent member relationships', () => {
  const n = fixtureNetwork(); assert.equal(n.people.length, 1); assert.equal(n.relationships.length, 2);
  assert.deepEqual(n.relationships.map(r => r.memberId).sort(), ['lerato', 'tom']);
});
test('names alone never merge', () => {
  const n = normalize([record({ url: null }), record({ key: 'x:1', url: null })]); assert.equal(n.people.length, 2);
});
test('ambiguous exact emails with conflicting URLs remain separate', () => {
  const records = [record({ email: 'same@example.test' }), record({ key: 'x', url: `${url}-2`, email: 'same@example.test' })];
  const result = resolveIdentities(records); assert.equal(result.ambiguousEmails, 1); assert.notEqual(result.ids.get(records[0].key), result.ids.get('x'));
});
test('consistent unambiguous exact email merges a contact into a URL person', () => {
  const n = normalize([record({ email: 'same@example.test' }), record({ key: 'contact:1', kind: 'contact', url: null, email: 'SAME@example.test', memberId: 'tom' })]);
  assert.equal(n.people.length, 1); assert.equal(n.relationships.length, 2);
});
test('conflicting names prevent email-only merge', () => {
  const n = normalize([record({ email: 'same@example.test' }), record({ key: 'x', url: null, name: 'Other Person', email: 'same@example.test' })]);
  assert.equal(n.people.length, 2);
});
test('missing enrichment preserves the person and null evidence', () => {
  const n = normalize([record({ fields: { Position: null } })]);
  assert.equal(n.people.length, 1); assert.ok(n.people[0].warnings.some(w => w.includes('No enrichment')));
  assert.ok(Object.values(n.evidence).some(e => e.field === 'Position' && e.value === null));
});
test('duplicate messages are deduplicated independently of row id', () => {
  const m = record({ kind: 'message', fields: { CONTENT: 'Can we discuss the project?' }, direction: 'in', date: '2026-11-01T10:00:00Z' });
  const n = normalize([m, { ...m, key: 'message:2', record: 2 }]);
  assert.equal(n.diagnostics.duplicateMessages, 1); assert.equal(n.relationships[0].interactions.length, 1);
});
test('future fetched_at is flagged without discarding the facts', () => {
  const n = normalize([record({ kind: 'profile', memberId: undefined, date: '2026-12-09', fields: { headline: 'Engineer' } })]);
  assert.equal(n.diagnostics.futureProfiles, 1); assert.equal(n.people[0].headline, 'Engineer'); assert.equal(n.relationships.length, 0);
});
