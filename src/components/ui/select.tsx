import type { SelectHTMLAttributes } from 'react';
import { control } from './variants';
export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${control} ${className}`} {...props} />;
}
