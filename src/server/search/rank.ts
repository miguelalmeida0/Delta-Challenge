import type { CandidateResult } from '../../domain/search';
export function rankCandidates(candidates: CandidateResult[], semantic: boolean) {
  const supported = (c: CandidateResult) => c.assessments.filter(a => a.status === 'supported').length;
  const contradicted = (c: CandidateResult) => c.assessments.filter(a => a.status === 'contradicted').length;
  return [...candidates].sort((a, b) => {
    if (semantic) {
      const confirmed = Number(b.classification === 'confirmed') - Number(a.classification === 'confirmed');
      if (confirmed) return confirmed;
      if (supported(a) !== supported(b)) return supported(b) - supported(a);
      if (contradicted(a) !== contradicted(b)) return contradicted(a) - contradicted(b);
    }
    return b.retrievalScore - a.retrievalScore || (b.routes[0]?.score ?? 0) - (a.routes[0]?.score ?? 0) || a.person.id.localeCompare(b.person.id);
  });
}
