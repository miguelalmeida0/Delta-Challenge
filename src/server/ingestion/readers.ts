import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'csv-parse/sync';
import { MEMBERS, type MemberId, type SourceKind } from '../../domain/network';
import { normalizeLinkedIn } from '../identity/resolve';
export interface SourceRecord {
  key: string; source: string; record: number; kind: SourceKind; memberId?: MemberId;
  url: string | null; email: string | null; name: string; fields: Record<string, unknown>;
  date?: string; direction?: 'in' | 'out';
}
export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const header = lines.findIndex(l => l.startsWith('First Name,Last Name,URL,'));
  return parse((header >= 0 ? lines.slice(header).join('\n') : text), { columns: true, skip_empty_lines: true, bom: true });
}
export async function readSources(root: string) {
  const records: SourceRecord[] = []; let skippedMessages = 0;
  for (const member of MEMBERS) {
    for (const file of ['Connections.csv', ...(member.id === 'tom' ? ['google_contacts.csv'] : [])]) {
      const source = `${member.folder}/${file}`;
      const rows = parseCsv(await readFile(join(root, source), 'utf8'));
      rows.forEach((r, i) => records.push({ key: `${source}:${i + 1}`, source, record: i + 1,
        kind: file === 'Connections.csv' ? 'connection' : 'contact', memberId: member.id,
        url: normalizeLinkedIn(r.URL), email: r['Email Address'] || r['E-mail 1 - Value'] || null,
        name: [r['First Name'], r['Last Name']].filter(Boolean).join(' ').trim() || 'Unnamed contact',
        fields: r, date: r['Connected On'] || undefined }));
    }
    const source = `${member.folder}/messages.csv`;
    const ownerUrl = `https://www.linkedin.com/in/${member.slug}`;
    parseCsv(await readFile(join(root, source), 'utf8')).forEach((r, i) => {
      const sender = normalizeLinkedIn(r['SENDER PROFILE URL']);
      const recipients = (r['RECIPIENT PROFILE URLS']?.match(/https?:\/\/[^\s,;]+/g) ?? []).map(normalizeLinkedIn);
      const direction = sender === ownerUrl ? 'out' : 'in';
      if (recipients.length !== 1 || !sender || !recipients[0] || (direction === 'in' && recipients[0] !== ownerUrl)) { skippedMessages++; return; }
      const url = direction === 'out' ? recipients[0] : sender;
      if (url === ownerUrl) { skippedMessages++; return; }
      records.push({ key: `${source}:${i + 1}`, source, record: i + 1, kind: 'message', memberId: member.id,
        url, email: null, name: direction === 'out' ? r.TO : r.FROM, fields: r,
        date: r.DATE.replace(' UTC', 'Z').replace(' ', 'T'), direction });
    });
  }
  const source = 'enrichment/public_profiles.jsonl';
  (await readFile(join(root, source), 'utf8')).split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const p = JSON.parse(line) as Record<string, unknown>;
    if (typeof p.profile_url !== 'string') throw new Error(`Missing profile_url at ${source}:${i + 1}`);
    records.push({ key: `${source}:${i + 1}`, source, record: i + 1, kind: 'profile',
      url: normalizeLinkedIn(p.profile_url), email: null, name: typeof p.full_name === 'string' ? p.full_name : 'Unnamed profile',
      fields: p, date: typeof p.fetched_at === 'string' ? p.fetched_at : undefined });
  });
  return { records, skippedMessages };
}
