import type { ReactNode } from 'react';
import { tones } from './variants';
export function StatusBadge({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-label font-semibold leading-tight ${tones[tone]}`}>{children}</span>;
}
