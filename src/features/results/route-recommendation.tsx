import { MEMBERS } from '../../domain/network';
import type { RouteRecommendation as Route } from '../../domain/search';
import { StatusBadge } from '../../components/ui/status-badge';
export function RouteRecommendation({ routes, personName }: { routes: Route[]; personName: string }) {
  const primary = routes[0];
  if (!primary) return <p className="text-small text-muted">No introduction route established.</p>;
  const member = MEMBERS.find(m => m.id === primary.memberId)!;
  return <aside className="rounded-control bg-subdued p-5" aria-label={`Introduction route for ${personName}`}>
    <p className="text-label font-semibold uppercase tracking-widest text-muted">{primary.direct ? 'Your direct connection' : 'Who to approach'}</p>
    <div className="my-4 flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-small text-inverse" aria-hidden="true">{member.name.split(' ').map(s => s[0]).join('')}</span>
      <div><p className="font-semibold">{member.name}</p><p className="text-label text-secondary">{primary.direct ? 'Already in your network' : 'Member of your shared group'}</p></div>
    </div>
    <StatusBadge tone={primary.strength === 'limited' ? 'unknown' : 'neutral'}>{primary.strength === 'context' ? 'Recorded relationship context' : primary.strength === 'reciprocal' ? 'Reciprocal interactions' : 'Limited relationship evidence'}</StatusBadge>
    <p className="mt-3 text-small leading-relaxed text-secondary">{primary.explanation}</p>
    {routes.length > 1 && <div className="mt-5 border-t border-strong pt-4"><p className="mb-2 text-label font-semibold text-muted">ALTERNATIVE ROUTES</p>
      <ul className="space-y-3">{routes.slice(1).map(r => <li key={r.memberId} className="text-small"><p className="font-semibold">{MEMBERS.find(m => m.id === r.memberId)?.name}</p><p className="mt-1 text-label text-secondary">{r.explanation}</p></li>)}</ul>
    </div>}
  </aside>;
}
