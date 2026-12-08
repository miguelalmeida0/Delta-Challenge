import type { ReactNode } from 'react';
import { focus } from './variants';
export function Disclosure({ label, children }: { label: string; children: ReactNode }) {
  return <details className="group rounded-control border border-subtle bg-surface">
    <summary className={`rounded-control px-4 py-3 text-small font-semibold text-secondary ${focus}`}>{label}</summary>
    <div className="border-t border-subtle p-4">{children}</div>
  </details>;
}
