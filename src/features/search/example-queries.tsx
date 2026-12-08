import { EXAMPLES } from '../../domain/examples';
import { Button } from '../../components/ui/button';
export function ExampleQueries({ onSelect }: { onSelect: (query: string) => void }) {
  return <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Example requests">
    <span className="mr-1 text-label text-muted">TRY A REQUEST</span>
    {EXAMPLES.map(e => <Button key={e.label} variant="secondary" className="min-h-10 px-3 font-normal" onClick={() => onSelect(e.query)}>{e.label}</Button>)}
  </div>;
}
