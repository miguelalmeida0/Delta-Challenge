import { createHash } from 'node:crypto';
export const stableId = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 20);
export function normalizeLinkedIn(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim().match(/^https?:\/\//i) ? value.trim() : `https://${value.trim()}`);
    if (!/^(?:[a-z]{2,3}\.)?linkedin\.com$/i.test(url.hostname)) return null;
    const match = url.pathname.match(/^\/in\/([^/]+)\/?$/i);
    if (!match || /^(unknown|deleted|private|linkedin-member)$/i.test(match[1])) return null;
    const slug = decodeURIComponent(match[1]).toLowerCase();
    if (/[\s/?#\\\u0000-\u001f]/.test(slug)) return null;
    return `https://www.linkedin.com/in/${slug}`;
  } catch { return null; }
}
export interface IdentityRecord { key: string; url: string | null; email: string | null; name: string }
const comparableName = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export function resolveIdentities(records: IdentityRecord[]) {
  const keys = new Map(records.map(r => [r.key, r.url ? `url:${r.url}` : `record:${r.key}`]));
  const emails = new Map<string, IdentityRecord[]>();
  for (const r of records) if (r.email) {
    const email = r.email.trim().toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) emails.set(email, [...(emails.get(email) ?? []), r]);
  }
  let ambiguousEmails = 0;
  for (const [email, rows] of emails) {
    const urls = new Set(rows.map(r => r.url).filter(Boolean));
    const names = new Set(rows.map(r => comparableName(r.name)).filter(Boolean));
    if (urls.size > 1 || names.size > 1) { ambiguousEmails++; continue; }
    const key = urls.size ? `url:${[...urls][0]}` : `email:${email}`;
    for (const r of rows) keys.set(r.key, key);
  }
  return { ids: new Map([...keys].map(([key, value]) => [key, `p-${stableId(value)}`])), ambiguousEmails };
}
