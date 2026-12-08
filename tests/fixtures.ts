import type { SourceRecord } from '../src/server/ingestion/readers';
import { normalize } from '../src/server/ingestion/normalize';
export const url = 'https://www.linkedin.com/in/example-engineer';
export function record(overrides: Partial<SourceRecord> = {}): SourceRecord {
  return { key: 'connections.csv:1', source: 'connections.csv', record: 1, kind: 'connection', memberId: 'lerato',
    url, email: null, name: 'Example Engineer', fields: { Position: 'Senior Backend Engineer', Company: 'Example' }, ...overrides };
}
export function fixtureNetwork() {
  return normalize([record(), record({ key: 'profiles.jsonl:1', source: 'profiles.jsonl', kind: 'profile', memberId: undefined,
    fields: { full_name: 'Example Engineer', headline: 'Senior Backend Engineer', about: 'Python, Postgres. Looking for my next role.', skills: ['Python', 'Postgres'], location: 'Berlin, Germany' }, date: '2026-10-01' }),
  record({ key: 'other.csv:1', source: 'other.csv', memberId: 'tom' })]);
}
