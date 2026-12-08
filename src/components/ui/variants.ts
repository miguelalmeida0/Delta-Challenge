export const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus';
export const control = `min-h-control rounded-control border border-strong bg-surface px-3 text-body text-foreground ${focus} disabled:cursor-not-allowed disabled:opacity-50`;
export const tones = {
  supported: 'bg-supported-bg text-supported',
  unknown: 'bg-uncertain-bg text-uncertain',
  contradicted: 'bg-contradicted-bg text-contradicted',
  degraded: 'bg-degraded-bg text-degraded',
  neutral: 'bg-subdued text-secondary',
} as const;
