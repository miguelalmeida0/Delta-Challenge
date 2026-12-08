import type { Evidence, Person } from '../../domain/network';
import type { Criterion, CriterionAssessment } from '../../domain/search';
import { seedDate, withinWindow } from '../../domain/date-window';
export function searchableEvidence(e: Evidence): boolean {
  if (e.value === null || e.value === '') return false;
  return (e.kind === 'profile' && /^(headline|location|about|skills\[|experience\[)/.test(e.field))
    || (e.kind === 'connection' && /^(Company|Position)$/.test(e.field))
    || (e.kind === 'contact' && /^(Organization Name|Organization Title|Notes)$/.test(e.field));
}
export function signal(criterion: Criterion, facts: Evidence[], person: Person, referenceDate: string): CriterionAssessment {
  let matches = facts.filter(e => criterion.terms.some(t => e.text.toLowerCase().includes(t)));
  if (criterion.id === 'berlin') matches = matches.filter(e => e.field === 'location');
  if (criterion.id === 'senior') matches = facts.filter(e => criterion.terms.some(t => e.text.toLowerCase().includes(t)) || /\b(?:[5-9]|[1-9]\d+)\s*(?:years|yrs)\b/i.test(e.text));
  if (criterion.id === 'seed' || criterion.id === 'recent') matches = matches.filter(e => /\bseed\b/i.test(e.text) && /raised|closed/i.test(e.text));
  let status: CriterionAssessment['status'] = 'unknown';
  let caveat = matches.length ? 'Keyword evidence found; semantic fit has not been verified.' : 'No explicit supporting evidence found.';
  if (criterion.id.startsWith('exclude-') && matches.length) {
    status = 'contradicted'; caveat = 'The record contains a term explicitly excluded by this request; inspect context.';
  }
  if (criterion.id === 'recent' && matches.length) {
    const dated = matches.map(e => ({ e, range: seedDate(e.text) })).filter(x => x.range);
    const outcomes = dated.map(x => withinWindow(x.range!, '2024-12-08', referenceDate));
    if (outcomes.length && outcomes.every(s => s === 'contradicted')) { status = 'contradicted'; caveat = 'The recorded seed event falls outside the requested date window.'; }
    else caveat = dated.length ? `Seed date precision: ${dated.map(x => x.range!.precision).join(', ')}. ${outcomes.includes('unknown') ? 'The date range overlaps the boundary; timing is uncertain.' : 'Check the funding company against the founder role.'}` : 'Seed funding is mentioned but its event date is unknown.';
  }
  if (criterion.id === 'growth') {
    matches = facts.filter(e => /from (?:\d+|zero|scratch)|first sales hire|team to \d+/i.test(e.text));
    const bad = matches.find(e => /from ([1-9]\d*) to \d+/i.test(e.text));
    if (bad && !matches.some(e => /from (?:0|zero|scratch)|first sales hire/i.test(e.text))) {
      status = 'contradicted'; caveat = 'The stated starting team size is above zero.';
    } else caveat = 'Starting at zero and reaching at least 20 must describe the same sales team.';
  }
  if (criterion.id === 'employer') {
    const company = criterion.terms[0];
    const escaped = company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const former = matches.some(e => new RegExp(`(?:ex-|former.*)${escaped}|${escaped}.*before`, 'i').test(e.text)
      || (/^experience\[/.test(e.field) && e.value !== null && typeof e.value === 'object' && 'end' in e.value && String((e.value as Record<string, unknown>).company).toLowerCase() === company));
    const current = matches.some(e => e.field === 'headline' && new RegExp(`(?:@|at)\\s+${escaped}`, 'i').test(e.text));
    if (former && !current) { status = 'contradicted'; caveat = 'The evidence describes former employment, not a current role.'; }
    else if (person.warnings.some(w => w.includes('different employers'))) caveat = 'Conflicting current-employer claims. Verify current employment before approaching.';
    else caveat = 'A connection snapshot or keyword alone does not establish current employment.';
  }
  if (criterion.id === 'availability') {
    const unavailable = matches.find(e => /not (?:open|looking)|no plans to (?:move|leave)|not interested in (?:a )?new role/i.test(e.text));
    if (unavailable) { status = 'contradicted'; caveat = 'The record explicitly indicates no current interest in a new role.'; }
    const future = matches.find(e => /(?:from|in)\s+(?:Q[1-4]\s+)?20\d{2}/i.test(e.text));
    if (future) {
      const year = future.text.match(/(?:from|in)\s+(?:Q[1-4]\s+)?(20\d{2})/i)?.[1];
      if (year && year > referenceDate.slice(0, 4)) caveat = 'Only future availability is stated; do not assume immediate availability.';
    }
  }
  return { criterionId: criterion.id, status, evidenceIds: matches.slice(0, 3).map(e => e.id), caveat };
}
