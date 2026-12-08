import type { Network, Person, Evidence } from '../../domain/network';
import type { Criterion, CriterionAssessment } from '../../domain/search';
import { searchableEvidence, signal } from './evidence-signals';
import { queryTokens } from './interpret';
export interface Retrieved { person: Person; facts: Evidence[]; signals: CriterionAssessment[]; score: number }
export function buildIndex(network: Network) {
  const connected = new Set(network.relationships.map(r => r.personId));
  return network.people.filter(p => connected.has(p.id)).map(person => ({ person,
    facts: person.evidenceIds.map(id => network.evidence[id]).filter(searchableEvidence) }));
}
export function retrieve(index: ReturnType<typeof buildIndex>, query: string, criteria: Criterion[], referenceDate: string): Retrieved[] {
  const tokens = queryTokens(query);
  return index.map(({ person, facts }) => {
    const signals = criteria.map(c => signal(c, facts, person, referenceDate));
    const matched = signals.filter(s => s.evidenceIds.length && s.status !== 'contradicted').length;
    const text = facts.map(e => e.text).join(' ').toLowerCase();
    const tokenHits = tokens.filter(t => text.includes(t)).length;
    const richHits = facts.filter(e => /^(about|headline|Notes|experience\[)/.test(e.field)).reduce((n, e) => n + tokens.filter(t => e.text.toLowerCase().includes(t)).length, 0);
    const contradictions = signals.filter(s => s.status === 'contradicted').length;
    return { person, facts, signals, score: matched * 12 + tokenHits * 2 + Math.min(richHits, 20) - contradictions * 15 };
  }).filter(r => r.score >= Math.max(12, criteria.length * 4) && (r.signals.some(s => s.evidenceIds.length > 0) || tokens.some(t => r.facts.some(e => e.text.toLowerCase().includes(t)))))
    .sort((a, b) => b.score - a.score || a.person.id.localeCompare(b.person.id)).slice(0, 40);
}
