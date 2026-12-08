import { Avatar } from '../../components/avatar';
import type { CandidateResult as Candidate, Criterion } from '../../domain/search';
import { StatusBadge } from '../../components/ui/status-badge';
import { CriterionList } from './criterion-list';
import { RouteRecommendation } from './route-recommendation';
import { EvidenceDisclosure } from './evidence-disclosure';
export function CandidateResult({ candidate: c, criteria, index }: { candidate: Candidate; criteria: Criterion[]; index: number }) {
  return <article className="person-result" aria-label={c.person.name}>
    <Avatar name={c.person.id} className="person-face"/><div className="mb-5 flex items-start gap-4">

      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-3"><h3 className="font-display text-section">{c.person.name}</h3>
        <StatusBadge tone={c.classification === 'confirmed' ? 'supported' : 'unknown'}>{c.classification === 'confirmed' ? 'Confirmed against evidence' : c.classification === 'keyword' ? 'Keyword lead · unverified' : 'Partial match'}</StatusBadge>
      </div><p className="mt-1 text-small text-secondary">{c.person.headline || 'Role not recorded'}{c.person.location && ` · ${c.person.location}`}</p></div>
    </div>
    <div className="candidate-details">
      <div className="min-w-0"><p className="text-small leading-relaxed text-secondary">{c.explanation}</p>

      </div>
      <RouteRecommendation routes={c.routes} personName={c.person.name} />
    </div>
    <div className="mt-6"><EvidenceDisclosure evidence={c.evidence}>        <CriterionList criteria={criteria} assessments={c.assessments} />
        {c.limitations.length > 0 && <div className="mt-5 border-l-2 border-strong pl-4"><p className="text-label font-semibold text-muted">BEFORE YOU REACH OUT</p>
          <ul className="mt-2 space-y-2 text-small leading-relaxed text-secondary">{c.limitations.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>}</EvidenceDisclosure></div>
  </article>;
}
