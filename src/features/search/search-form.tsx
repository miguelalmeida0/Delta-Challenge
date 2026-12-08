'use client';
import { MEMBERS, type MemberId } from '../../domain/network';
import { Button } from '../../components/ui/button';
import { TextInput } from '../../components/ui/text-input';
import { Select } from '../../components/ui/select';
export function SearchForm({ query, requester, loading, onQuery, onRequester, onSubmit }: {
  query: string; requester: MemberId; loading: boolean; onQuery: (value: string) => void;
  onRequester: (value: MemberId) => void; onSubmit: () => void;
}) {
  return <form onSubmit={e => { e.preventDefault(); onSubmit(); }} className="rounded-panel border border-subtle bg-surface p-5 shadow-panel sm:p-7">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <label htmlFor="query" className="text-small font-semibold">Who are you looking for?</label>
      <div className="flex items-center gap-2"><label htmlFor="requester" className="text-small text-muted">Searching as</label>
        <Select id="requester" value={requester} onChange={e => onRequester(e.target.value as MemberId)} className="text-small">
          {MEMBERS.map(m => <option value={m.id} key={m.id}>{m.name.split(' ')[0]}</option>)}
        </Select>
      </div>
    </div>
    <TextInput id="query" value={query} onChange={e => onQuery(e.target.value)} rows={3} minLength={3} maxLength={600} required
      placeholder="e.g. An angel investor in Berlin who has backed B2B SaaS at pre-seed"
      aria-describedby="query-hint" />
    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
      <p id="query-hint" className="max-w-md text-small text-muted">Describe the experience, location and context that matter.</p>
      <Button type="submit" disabled={query.trim().length < 3}>{loading ? 'Search again' : 'Search the network'} <span aria-hidden="true">↗</span></Button>
    </div>
  </form>;
}
