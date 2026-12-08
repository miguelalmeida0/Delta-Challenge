import { createHash, timingSafeEqual } from 'node:crypto';
export function validDemoAuth(header: string | null, password: string): boolean {
  if (!header?.startsWith('Basic ') || !password) return false;
  const expected = createHash('sha256').update(`delta:${password}`).digest();
  const actual = createHash('sha256').update(Buffer.from(header.slice(6), 'base64')).digest();
  return timingSafeEqual(actual, expected);
}
