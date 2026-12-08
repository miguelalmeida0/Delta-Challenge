'use client';
import { MEMBERS, type MemberId } from '../../domain/network';
import { Button } from '../../components/ui/button';
import { TextInput } from '../../components/ui/text-input';
import { Select } from '../../components/ui/select';
export function SearchForm({ query, requester, loading, onQuery, onRequester, onSubmit }: {
  query: string; requester: MemberId; loading: boolean; onQuery: (value: string) => void;
  onRequester: (value: MemberId) => void; onSubmit: () => void;
}) {
  return <div><form onSubmit={e=>{e.preventDefault();onSubmit();}} className="search" role="search">
    <label htmlFor="query" className="sr-only">Who are you looking for?</label><input id="query" value={query} onChange={e=>onQuery(e.target.value)} minLength={3} maxLength={600} required placeholder="Who are you looking for?" />
    <button type="submit" aria-label="Search the network" disabled={query.trim().length<3}>{loading?'Searching…':'Search'}</button>
  </form><div className="requester"><label htmlFor="requester">Searching as</label><select id="requester" value={requester} onChange={e=>onRequester(e.target.value as MemberId)}>{MEMBERS.map(m=><option key={m.id} value={m.id}>{m.name.split(' ')[0]}</option>)}</select></div></div>;
}
