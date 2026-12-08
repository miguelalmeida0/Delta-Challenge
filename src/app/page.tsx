import { SearchWorkspace } from '../features/search/search-workspace';
import { loadNetwork } from '../server/search/load';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const network = await loadNetwork().catch(() => null);
  return <main className="mx-auto max-w-content px-5 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle py-6">
      <a href="/" aria-label="Ava home" className="font-display text-4xl tracking-tight text-accent focus-visible:outline-2 focus-visible:outline-focus">ava<span className="text-strong">.</span></a>
      <div className="flex items-center gap-3"><div className="flex -space-x-2" aria-hidden="true">{['L', 'J', 'P', 'T'].map(n => <span key={n} className="flex size-8 items-center justify-center rounded-full border-2 border-canvas bg-subdued text-label font-semibold text-accent">{n}</span>)}</div><span className="text-small text-secondary">Your shared network</span></div>
    </header>
    <SearchWorkspace peopleCount={network?.diagnostics.networkPeople ?? null} />
  </main>;
}
