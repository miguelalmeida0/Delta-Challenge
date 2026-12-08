import type { TextareaHTMLAttributes } from 'react';
import { control } from './variants';
export function TextInput({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${control} w-full resize-y py-4 leading-relaxed ${className}`} {...props} />;
}
