import type { ButtonHTMLAttributes } from 'react';
import { focus } from './variants';
const variants = {
  primary: 'bg-accent text-inverse hover:bg-accent-hover border-accent',
  secondary: 'bg-surface text-foreground border-subtle hover:border-strong hover:bg-subdued',
  quiet: 'bg-transparent text-secondary border-transparent hover:bg-subdued',
};
export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) {
  return <button className={`inline-flex min-h-control items-center justify-center gap-2 rounded-control border px-5 py-2 text-small font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-disabled disabled:text-muted ${focus} ${variants[variant]} ${className}`} {...props} />;
}
