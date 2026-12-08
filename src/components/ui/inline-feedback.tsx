import type { ReactNode } from 'react';
import { tones } from './variants';
export function InlineFeedback({ tone = 'neutral', children, error = false }: { tone?: keyof typeof tones; children: ReactNode; error?: boolean }) {
  return <div role={error ? 'alert' : 'status'} className={`rounded-control px-4 py-3 text-small leading-relaxed ${tones[tone]}`}>{children}</div>;
}
