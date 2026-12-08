import type { SearchResponse } from '../../domain/search';
import { CandidateResult } from './candidate-result';
import { InlineFeedback } from '../../components/ui/inline-feedback';
import { Button } from '../../components/ui/button';
export function ResultsList({ result, onRetry }: { result: SearchResponse; onRetry: () => void }) {
  const groups = [{ title: 'Confirmed against supplied evidence', candidates: result.confirmed },
    { title: result.execution.mode === 'degraded' ? 'Keyword leads to review' : 'Partial matches', candidates: result.partial }];
  return <section className="mt-10" aria-label="Search results">
    <div className="mb-5"><p className="text-label font-semibold uppercase tracking-widest text-muted">Your search</p><h2 className="mt-2 font-display text-section">{result.request.query}</h2>
      <p className="mt-2 text-small text-muted">{result.interpretation}</p>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Interpreted criteria">{result.criteria.map(c => <li key={c.id} className="rounded-full border border-subtle px-3 py-1 text-label text-secondary">{c.label}</li>)}</ul>
    </div>
    {result.execution.mode === 'degraded' && <InlineFeedback tone="degraded"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{result.execution.message}</p><p>These are keyword leads, not confirmed matches. Review the evidence and unknowns.</p></div><Button variant="secondary" onClick={onRetry}>Retry search</Button></div></InlineFeedback>}
    {!result.confirmed.length && !result.partial.length && <div className="mt-6 rounded-panel border border-subtle bg-surface p-8"><h3 className="font-display text-section">No matching evidence found.</h3><p className="mt-2 text-small text-muted">Try a broader role, skill or company. Your request is preserved above.</p></div>}
    {groups.filter(g => g.candidates.length).map(g => <div className="mt-7" key={g.title}><div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-small font-semibold">{g.title}</h2><span className="text-label text-muted">{g.candidates.length} results · as of 8 Dec 2026</span></div>
      <div className="space-y-5">{g.candidates.map((candidate, i) => <CandidateResult key={candidate.person.id} candidate={candidate} criteria={result.criteria} index={i} />)}</div>
    </div>)}
    <div className="mt-6 space-y-1 text-label leading-relaxed text-muted">{result.warnings.map(w => <p key={w}>{w}</p>)}</div>
  </section>;
}
