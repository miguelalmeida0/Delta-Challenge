'use client';
import { useState } from 'react';
import { MEMBERS, type MemberId } from '../../domain/network';
import { NetworkFlow, MEMBER_COLORS } from './network-flow';
import { SearchForm } from './search-form';
import { ExampleQueries } from './example-queries';
import { useSearch } from './use-search';
import { ResultsList } from '../results/results-list';
import { InlineFeedback } from '../../components/ui/inline-feedback';
import { Button } from '../../components/ui/button';
export function SearchWorkspace({ peopleCount, memberships }: { peopleCount: number | null; memberships: string[][] }) {
  const [query, setQuery] = useState(''); const [requester, setRequester] = useState<MemberId>('lerato');
  const { result, loading, error, search, clear } = useSearch();
  const [focusedMember,setFocusedMember]=useState<string|null>(null);
  const [active,setActive]=useState<string[]>(MEMBERS.map(m=>m.id));
  const reach=memberships.filter(ids=>ids.some(id=>active.includes(id))).length;
  const filtered=result ? {...result,confirmed:result.confirmed.map(c=>({...c,routes:c.routes.filter(r=>active.includes(r.memberId))})).filter(c=>c.routes.length),partial:result.partial.map(c=>({...c,routes:c.routes.filter(r=>active.includes(r.memberId))})).filter(c=>c.routes.length)} : null;
  return <>
    <section className="hero"><div><h1>{MEMBERS.map((m,i)=><span key={m.id}>{i===3?' and ':i>0?', ':''}<i style={{color:MEMBER_COLORS[i],opacity:active.includes(m.id)?1:.28}}>{m.name.split(' ')[0]}</i></span>)} know <span className="n">{reach}</span> people.</h1><p className="lede">Ask for anyone. Ava searches your shared networks and shows the evidence behind each match, and who could introduce you.</p>
    <SearchForm query={query} requester={requester} loading={loading} onQuery={setQuery} onRequester={id => { setRequester(id); setFocusedMember(id); clear(); }} onSubmit={() => search(query, requester)} /></div>
    <NetworkFlow focusedMember={focusedMember} active={active} reach={reach} memberships={memberships} onToggle={id=>setActive(a=>a.includes(id)?a.filter(x=>x!==id):[...a,id])} loading={loading}/></section>
    <p className="hint" aria-live="polite">{active.length===4?'Tap a person to leave their network out':`${reach} people in selected networks. Tap again to bring a network back.`}</p><div className="workspace-body">
    <ExampleQueries onSelect={value => { setQuery(value); void search(value, requester); }} />
    <div aria-live="polite" aria-atomic="true" className="sr-only">{loading ? 'Searching your network.' : result ? `${result.confirmed.length} confirmed matches and ${result.partial.length} other results.` : ''}</div>
    {loading && <div className="mt-8"><InlineFeedback>Searching the supplied network and checking available evidence…</InlineFeedback></div>}
    {error && <div className="mt-8"><InlineFeedback tone="contradicted" error><p>{error}</p><Button variant="secondary" className="mt-3" onClick={() => search(query, requester)}>Try again</Button></InlineFeedback></div>}
    {filtered && <ResultsList result={filtered} onRetry={() => search(filtered.request.query, filtered.request.requesterId)} />}
    {!result && !loading && !error && <section className="my-12 grid gap-8 border-t border-subtle pt-8 sm:grid-cols-3" aria-label="How search works">
      {[['01', 'Start with what matters', 'Skills, stage, sector or a specific company. Ask in your own words.'], ['02', 'Look beyond a job title', 'Inspect source evidence, missing information and conflicting claims.'], ['03', 'Find your way in', 'Compare direct connections and introduction routes across four members.']].map(([n, title, copy]) => <div key={n}><span className="font-mono text-label text-muted">{n}</span><h2 className="mt-3 text-small font-semibold">{title}</h2><p className="mt-2 text-small leading-relaxed text-muted">{copy}</p></div>)}
    </section>}
    <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-subtle py-6 text-label text-muted"><p>Private local workspace · Synthetic assessment data</p><p>{peopleCount === null ? 'Dataset not yet imported' : `${peopleCount} network records`} · 4 members · Reference date: 8 Dec 2026</p></footer>
  </div></>;
}
