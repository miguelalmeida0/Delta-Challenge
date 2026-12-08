import type { Criterion } from '../../domain/search';
type Rule = [string, string, RegExp, string[]];
const RULES: Rule[] = [
  ['angel', 'Personal angel investment experience', /angel|business angel/i, ['angel', 'first cheque', 'investments']],
  ['berlin', 'Based in Berlin', /berlin/i, ['berlin']],
  ['b2b', 'Has backed B2B SaaS', /b2b.*(?:saas|software)|(?:saas|software).*b2b/i, ['b2b saas', 'b2b software']],
  ['preseed', 'Investments at pre-seed', /pre[ -]?seed/i, ['pre-seed', 'preseed', 'first cheque']],
  ['sales', 'Sales team leadership', /sales team|sales leadership|sales.*(?:scale|built)|scaled.*sales/i, ['sales', 'cro', 'aes', 'sdrs']],
  ['dach', 'DACH market experience', /dach|germany.*austria.*switzerland/i, ['dach', 'germany, austria, switzerland']],
  ['growth', 'Built a sales team from zero to at least 20', /(?:zero|scratch|\b0\b).*(?:20|twenty)|(?:20|twenty).*(?:zero|scratch|\b0\b)/i, ['from scratch', 'from 0', 'from zero', 'first sales hire', 'team to', 'people']],
  ['advice', 'Willingness to advise', /advis[eo]|advisory|mentor/i, ['advising', 'advisor', 'adviser', 'happy to help', 'mentor']],
  ['senior', 'Senior engineering experience', /senior|staff engineer|experienced.*engineer/i, ['senior', 'staff engineer', 'principal engineer']],
  ['backend', 'Backend engineering', /back[ -]?end/i, ['backend', 'back-end', 'django', 'fastapi']],
  ['python', 'Python experience', /python/i, ['python']],
  ['postgres', 'Postgres experience', /postgres/i, ['postgres', 'postgresql']],
  ['availability', 'Openness to a new role (timing must be checked)', /open.*(?:role|opportunit)|new role|new job|available|looking.*engineer/i, ['open to', 'opentowork', 'looking for', 'next role', 'new opportunities']],
  ['logistics', 'Logistics or supply-chain work', /logistics|supply[ -]chain|fulfilment|fulfillment/i, ['logistics', 'supply chain', 'fulfilment', 'fulfillment']],
  ['climate', 'Climate technology', /climate|cleantech|clean tech/i, ['climate', 'carbon', 'green energy', 'battery recycling', 'clean energy']],
  ['founder', 'Founder experience', /founders?|co-founder/i, ['founder', 'co-founder']],
  ['seed', 'Raised a seed round', /(?:raised|funded|closed).*seed|seed round/i, ['seed', 'raised', 'closed']],
  ['recent', 'Seed round between 2024-12-08 and 2026-12-08', /last (?:two|2) years|past (?:two|2) years/i, ['seed']],
  ['fractional', 'Fractional or part-time CFO', /fractional|part[ -]time|interim/i, ['fractional', 'part-time', 'interim']],
  ['cfo', 'CFO experience', /cfo|chief financial officer/i, ['cfo', 'chief financial officer']],
  ['fundraising', 'Fundraising delivery experience', /fundraising|financing rounds/i, ['fundraising', 'financing rounds', 'funding rounds', 'capital raise']],
  ['gmbh', 'Fundraising for German GmbHs', /gmbh/i, ['gmbh', 'kapitalerhöhung']],
];
const STOP = new Set('a an the in at for of to with who someone people person has have had us and or could might be me on from as by their they working work find need i we new last two years 20 zero backed scaled raised experience'.split(' '));
export function queryTokens(query: string) {
  const words = (query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(w => w.length > 2 && !STOP.has(w));
  return [...new Set(words.flatMap(w => w.length > 4 && w.endsWith('s') && !['saas', 'postgres'].includes(w) ? [w, w.slice(0, -1)] : [w]))];
}
export function interpret(query: string): Criterion[] {
  const criteria = RULES.filter(([, , pattern]) => pattern.test(query)).map(([id, label, , terms]) => ({ id, label, terms, required: true }));
  const company = query.match(/\bat\s+([A-Z][\w.-]+)/)?.[1];
  if (company && !/^(?:Berlin|DACH|Seed|Pre|Least)$/i.test(company)) criteria.push({ id: 'employer', label: `Currently at ${company}`, terms: [company.toLowerCase()], required: true });
  if (!criteria.length) return queryTokens(query).slice(0, 10).map((w, i) => ({ id: `keyword-${i}`, label: w, terms: [w], required: true }));
  return criteria.map(c => {
    const excluded = c.terms.some(term => query.toLowerCase().includes(`without ${term}`) || query.toLowerCase().includes(`not ${term}`) || query.toLowerCase().includes(`excluding ${term}`));
    return excluded ? { ...c, id: `exclude-${c.id}`, label: `Exclude: ${c.terms[0]}` } : c;
  });
}
