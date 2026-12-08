import type { Evidence } from './network';
import type { Criterion } from './search';
import { seedDate, withinWindow } from './date-window';
// These guards only veto unsupported conclusions. They never turn keyword hits into semantic support.
export function supportVeto(criterion: Criterion, cited: Evidence[], referenceDate: string): string | null {
  const text = cited.map(e => e.text).join('\n');
  if (criterion.id === 'recent') {
    const dated = cited.filter(e => /raised|closed/i.test(e.text)).map(e => seedDate(e.text)).filter(Boolean);
    if (!dated.some(d => withinWindow(d!, '2024-12-08', referenceDate) === 'supported')) return 'A seed-event date wholly within the requested window is not established by the citations.';
  }
  if (criterion.id === 'growth') {
    const startsAtZero = /from (?:0\b|zero|scratch)|first sales hire/i.test(text);
    const sizes = [...text.matchAll(/(?:team (?:to|of)|now|to)\s+(\d+)\b/gi)].map(m => Number(m[1]));
    if (!startsAtZero || !sizes.some(n => n >= 20)) return 'The cited evidence does not establish both a zero start and a team of at least 20.';
  }
  if (criterion.id === 'b2b' && (!/b2b/i.test(text) || !/saas|software.as.a.service/i.test(text) || !/invest|back|cheque|portfolio/i.test(text))) return 'Explicit B2B SaaS investment evidence is incomplete; software interest alone is insufficient.';
  if (criterion.id === 'gmbh' && (!/gmbh/i.test(text) || !/german|deutsch/i.test(text) || !/fundrais|financing|funding|kapital|capital/i.test(text))) return 'The citations do not establish fundraising for German GmbHs.';
  if (criterion.id === 'employer') {
    const company = criterion.terms[0].toLowerCase();
    const current = cited.some(e => e.kind === 'profile' && ((e.field === 'headline' && e.text.toLowerCase().includes(company) && !/ex-|former/i.test(e.text))
      || (/^experience\[/.test(e.field) && e.value && typeof e.value === 'object' && !('end' in e.value) && String((e.value as Record<string, unknown>).company).toLowerCase() === company)));
    if (!current) return 'A current employer claim is missing; a historic connection snapshot is insufficient.';
  }
  return null;
}
