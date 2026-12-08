import { REFERENCE_DATE, type Network, type Person, type Relationship } from '../../domain/network';
import { resolveIdentities, stableId } from '../identity/resolve';
import type { SourceRecord } from './readers';

export function normalize(records: SourceRecord[], skippedMessages = 0): Network {
  const { ids, ambiguousEmails } = resolveIdentities(records);
  const people = new Map<string, Person>(); const relationships = new Map<string, Relationship>();
  const evidence: Network['evidence'] = {}; const seenMessages = new Set<string>();
  const counts = { connection: 0, contact: 0, profile: 0, message: 0 };
  let duplicateMessages = 0, futureProfiles = 0;
  for (const r of records) {
    counts[r.kind]++;
    const id = ids.get(r.key)!;
    if (r.kind === 'message') {
      const fingerprint = JSON.stringify([r.memberId, id, r.date, r.direction, String(r.fields.CONTENT ?? '').trim()]);
      if (seenMessages.has(fingerprint)) { duplicateMessages++; continue; }
      seenMessages.add(fingerprint);
    }
    const person = people.get(id) ?? { id, name: r.name, aliases: [], profileUrl: r.url,
      headline: '', location: '', evidenceIds: [], warnings: [] };
    if (!person.aliases.includes(r.name)) person.aliases.push(r.name);
    if (r.url) person.profileUrl = r.url;
    if (r.kind === 'profile') {
      person.name = r.name;
      person.headline = String(r.fields.headline ?? person.headline);
      person.location = String(r.fields.location ?? '');
    } else if (!person.headline) person.headline = String(r.fields.Position || r.fields['Organization Title'] || '');
    const futureDated = r.kind === 'profile' && !!r.date && r.date > REFERENCE_DATE;
    if (futureDated) { futureProfiles++; person.warnings.push(`Profile retrieval date ${r.date} is after the evaluation date; freshness is unverified.`); }
    const add = (field: string, value: unknown) => {
      const eid = `e-${stableId(`${r.key}:${field}`)}`;
      evidence[eid] = { id: eid, personId: id, source: r.source, record: r.record, field, value,
        text: typeof value === 'string' ? value : JSON.stringify(value), kind: r.kind, date: r.date, futureDated };
      person.evidenceIds.push(eid); return eid;
    };
    // Keep original values (including nulls) and row/field locators. Raw records remain local.
    const fieldIds = new Map<string, string>();
    for (const [field, value] of Object.entries(r.fields)) {
      if (Array.isArray(value)) value.forEach((v, i) => fieldIds.set(`${field}[${i}]`, add(`${field}[${i}]`, v)));
      else fieldIds.set(field, add(field, value));
    }
    if (r.memberId) {
      const key = `${r.memberId}:${id}`;
      const rel = relationships.get(key) ?? { personId: id, memberId: r.memberId, evidenceIds: [], contextIds: [], interactions: [] };
      const routeId = r.kind === 'message' ? fieldIds.get('CONTENT')! : add('relationship', { member: r.memberId, type: r.kind, recorded: r.date ?? null });
      rel.evidenceIds.push(routeId);
      if (r.kind === 'contact' && r.fields.Notes) rel.contextIds.push(fieldIds.get('Notes')!);
      if (r.kind === 'message') rel.interactions.push({ evidenceId: routeId, date: r.date!, direction: r.direction!, text: String(r.fields.CONTENT ?? '') });
      relationships.set(key, rel);
    }
    people.set(id, person);
  }
  // Source disagreement is retained, never silently overwritten with a single employer.
  for (const p of people.values()) {
    const facts = p.evidenceIds.map(id => evidence[id]);
    const headline = facts.find(e => e.kind === 'profile' && e.field === 'headline')?.text ?? '';
    const active = facts.filter(e => /^experience\[/.test(e.field) && e.value && typeof e.value === 'object' && !('end' in e.value));
    const headlineCompany = headline.match(/(?:@|\bat\b|(?:co-)?founder,)\s+([^|()]+)/i)?.[1]?.trim();
    if (headlineCompany && active.some(e => !headlineCompany.toLowerCase().includes(String((e.value as Record<string, unknown>).company ?? '').toLowerCase()))) {
      p.warnings.push('Headline and open-ended work history name different employers; current employment needs verification.');
    }
    if (!facts.some(e => e.kind === 'profile')) p.warnings.push('No enrichment profile; connection snapshots may be outdated.');
    if ([...people.values()].some(other => other.id !== p.id && other.name.normalize('NFKC').toLowerCase() === p.name.normalize('NFKC').toLowerCase())) {
      p.warnings.push('Another unresolved record shares this name. Identities and relationships remain separate because no reliable identifier links them.');
    }
  }
  return { version: 1, referenceDate: REFERENCE_DATE, importedAt: new Date().toISOString(),
    people: [...people.values()], relationships: [...relationships.values()], evidence,
    diagnostics: { counts, people: people.size, networkPeople: new Set([...relationships.values()].map(r => r.personId)).size,
      relationships: relationships.size, duplicateMessages, unresolvedIdentities: [...people.values()].filter(p => !p.profileUrl).length,
      ambiguousEmails, futureProfiles, skippedMessages, warnings: ['CSV record locators are 1-based data rows, excluding headers and export notes. Unresolved identities remain separate.'] } };
}
