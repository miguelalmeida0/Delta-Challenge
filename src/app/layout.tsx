import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../styles/theme.css';
export const metadata: Metadata = { title: 'Ava — Your shared network', description: 'Evidence-led search across a small shared network.' };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
