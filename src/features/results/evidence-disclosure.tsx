import type { ReactNode } from 'react';
import type { Evidence } from '../../domain/network';
import { Disclosure } from '../../components/ui/disclosure';
export function EvidenceDisclosure({ evidence, children }: { evidence: Evidence[]; children?: ReactNode }) {
  const publicFacts = evidence.filter(e => e.kind !== 'message');
  const messages = evidence.filter(e => e.kind === 'message');
  const row = (e: Evidence) => <li key={e.id} className="min-w-0 border-b border-subtle py-3 last:border-0">
    <p className="break-words text-small leading-relaxed">{e.text}</p>
    <p className="mt-2 break-all text-label text-muted">{e.source} · record {e.record} · {e.field}{e.date && ` · recorded ${e.date}`}</p>
    <p className="mt-1 font-mono text-label text-muted">{e.id}</p>
  </li>;
  return <Disclosure label={`Inspect evidence · ${evidence.length} source fields`}>
    {children}<p className="mt-5 text-label leading-relaxed text-muted">Original supplied values. A source reference does not resolve conflicting claims. Record numbers exclude CSV headers and notes.</p>
    <ul className="mt-2">{publicFacts.map(row)}</ul>
    {messages.length > 0 && <div className="mt-4"><Disclosure label={`Private interaction excerpts · ${messages.length} synthetic messages`}><ul>{messages.map(row)}</ul></Disclosure></div>}
  </Disclosure>;
}
