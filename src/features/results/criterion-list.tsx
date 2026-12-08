import type { Criterion, CriterionAssessment } from '../../domain/search';
import { StatusBadge } from '../../components/ui/status-badge';
const labels = { supported: 'Supported', unknown: 'Unknown', contradicted: 'Contradicted' };
export function CriterionList({ criteria, assessments }: { criteria: Criterion[]; assessments: CriterionAssessment[] }) {
  return <ul className="mt-5 space-y-3">
    {assessments.map(a => <li key={a.criterionId} className="flex items-start gap-3 text-small">
      <StatusBadge tone={a.status}>{labels[a.status]}</StatusBadge>
      <div className="min-w-0"><p>{criteria.find(c => c.id === a.criterionId)?.label}</p>
        <p className="mt-1 text-label leading-relaxed text-muted">{a.caveat} {a.evidenceIds.length > 0 && `· ${a.evidenceIds.length} source field${a.evidenceIds.length === 1 ? '' : 's'}`}</p>
      </div>
    </li>)}
  </ul>;
}
