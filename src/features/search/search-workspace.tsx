'use client';
import { useState } from 'react';
import type { MemberId } from '../../domain/network';
import { SearchForm } from './search-form';
import { ExampleQueries } from './example-queries';
import { useSearch } from './use-search';
import { ResultsList } from '../results/results-list';
import { InlineFeedback } from '../../components/ui/inline-feedback';
import { Button } from '../../components/ui/button';
export function SearchWorkspace({ peopleCount }: { peopleCount: number | null }) {
  const [query, setQuery] = useState(''); const [requester, setRequester] = useState<MemberId>('lerato');
  const { result, loading, error, search, clear } = useSearch();
  return <>
    <section className="mb-8 mt-12 sm:mt-16"><p className="mb-4 text-label font-semibold uppercase tracking-widest text-accent">A shared network. A personal way in.</p>
      <h1 className="max-w-4xl font-display text-4xl leading-tight tracking-tight sm:text-page">The right person might<br className="hidden sm:block" /> already be one connection away.</h1>
      <p className="mt-5 max-w-xl text-body leading-relaxed text-secondary">Find people across your group’s networks. See the evidence behind each match, and who you could approach.</p>
    </section>
    <SearchForm query={query} requester={requester} loading={loading} onQuery={setQuery} onRequester={id => { setRequester(id); clear(); }} onSubmit={() => search(query, requester)} />
    <ExampleQueries onSelect={value => { setQuery(value); void search(value, requester); }} />
    <div aria-live="polite" aria-atomic="true" className="sr-only">{loading ? 'Searching your network.' : result ? `${result.confirmed.length} confirmed matches and ${result.partial.length} other results.` : ''}</div>
    {loading && <div className="mt-8"><InlineFeedback>Searching the supplied network and checking available evidence…</InlineFeedback></div>}
    {error && <div className="mt-8"><InlineFeedback tone="contradicted" error><p>{error}</p><Button variant="secondary" className="mt-3" onClick={() => search(query, requester)}>Try again</Button></InlineFeedback></div>}
    {result && <ResultsList result={result} onRetry={() => search(result.request.query, result.request.requesterId)} />}
    {!result && !loading && !error && <section className="my-12 grid gap-8 border-t border-subtle pt-8 sm:grid-cols-3" aria-label="How search works">
      {[['01', 'Start with what matters', 'Skills, stage, sector or a specific company. Ask in your own words.'], ['02', 'Look beyond a job title', 'Inspect source evidence, missing information and conflicting claims.'], ['03', 'Find your way in', 'Compare direct connections and introduction routes across four members.']].map(([n, title, copy]) => <div key={n}><span className="font-mono text-label text-muted">{n}</span><h2 className="mt-3 text-small font-semibold">{title}</h2><p className="mt-2 text-small leading-relaxed text-muted">{copy}</p></div>)}
    </section>}
    <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-subtle py-6 text-label text-muted"><p>Private local workspace · Synthetic assessment data</p><p>{peopleCount === null ? 'Dataset not yet imported' : `${peopleCount} network records`} · 4 members · Reference date: 8 Dec 2026</p></footer>
  </>;
}
