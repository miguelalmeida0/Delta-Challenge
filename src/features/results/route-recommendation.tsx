import { Avatar } from '../../components/avatar';
import { MEMBER_COLORS } from '../search/network-flow';
import { MEMBERS } from '../../domain/network';
import type { RouteRecommendation as Route } from '../../domain/search';
import { StatusBadge } from '../../components/ui/status-badge';
export function RouteRecommendation({ routes, personName }: { routes: Route[]; personName: string }) {
  const primary = routes[0];
  if (!primary) return <p className="text-small text-muted">No introduction route established.</p>;
  const member = MEMBERS.find(m => m.id === primary.memberId)!;
  return <aside className="route-panel" aria-label={`Introduction route for ${personName}`}>
    <p className="text-label font-semibold uppercase tracking-widest text-muted">{primary.direct ? 'Your direct connection' : 'Who to approach'}</p>
    <div className="my-4 flex items-center gap-3">
      <Avatar name={member.id} bg={MEMBER_COLORS[MEMBERS.findIndex(m=>m.id===member.id)]} className="route-avatar"/><span className="route-bar" style={{background:MEMBER_COLORS[MEMBERS.findIndex(m=>m.id===member.id)],height:primary.strength==='context'?10:primary.strength==='reciprocal'?7:3}}/><span className="route-dot"/>
      <div><p className="font-semibold">{member.name}</p><p className="text-label text-secondary">{primary.direct ? 'Already in your network' : 'Member of your shared group'}</p></div>
    </div>
    <StatusBadge tone={primary.strength === 'limited' ? 'unknown' : 'neutral'}>{primary.strength === 'context' ? 'Recorded relationship context' : primary.strength === 'reciprocal' ? 'Reciprocal interactions' : 'Limited relationship evidence'}</StatusBadge>
    <p className="mt-3 text-small leading-relaxed text-secondary">{primary.explanation}</p>
    {routes.length > 1 && <div className="mt-5 border-t border-strong pt-4"><p className="mb-2 text-label font-semibold text-muted">ALTERNATIVE ROUTES</p>
      <ul className="space-y-3">{routes.slice(1).map(r => <li key={r.memberId} className="text-small"><p className="font-semibold">{MEMBERS.find(m => m.id === r.memberId)?.name}</p><p className="mt-1 text-label text-secondary">{r.explanation}</p></li>)}</ul>
    </div>}
  </aside>;
}
