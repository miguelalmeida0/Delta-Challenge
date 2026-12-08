import { SearchWorkspace } from '../features/search/search-workspace';
import { loadNetwork } from '../server/search/load';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const network = await loadNetwork().catch(() => null);
  const memberships = network ? Object.values(network.relationships.reduce<Record<string,string[]>>((all,r) => { (all[r.personId] ??= []).push(r.memberId); return all; }, {})) : [];
  return <main><header className="top"><a href="/" aria-label="Ava home" className="brand"><svg viewBox="0 0 34 34" aria-hidden="true">{['#FF6B4A','#6E7BFF','#3DDC97','#FFC83D'].map((c,i)=><path key={c} d={`M3 ${5+i*7} C13 ${5+i*7},15 17,24 17`} stroke={c} strokeWidth="3.2" fill="none" strokeLinecap="round"/>)}<circle cx="26" cy="17" r="6.5" fill="currentColor"/></svg>ava</a><span className="text-small text-muted">Your shared network</span></header><SearchWorkspace peopleCount={network?.diagnostics.networkPeople ?? null} memberships={memberships}/></main>;
}
