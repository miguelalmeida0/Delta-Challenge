import { z } from 'zod';
import { REFERENCE_DATE } from '../../../domain/network';
import { getSearch } from '../../../server/search/load';
export const runtime = 'nodejs';
const input = z.object({ query: z.string().trim().min(3).max(600),
  requesterId: z.enum(['lerato', 'jonas', 'priya', 'tom']), referenceDate: z.literal(REFERENCE_DATE) }).strict();
export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!request.headers.get('content-type')?.includes('application/json')) return Response.json({ error: 'Use JSON for search requests.' }, { status: 415, headers });
  const body = await request.text();
  if (body.length > 4096) return Response.json({ error: 'Request is too large.' }, { status: 413, headers });
  let value: unknown;
  try { value = JSON.parse(body); } catch { return Response.json({ error: 'Invalid search request.' }, { status: 400, headers }); }
  const parsed = input.safeParse(value);
  if (!parsed.success) return Response.json({ error: 'Enter 3–600 characters and select a valid group member.' }, { status: 400, headers });
  try { return Response.json(await (await getSearch())(parsed.data), { headers }); }
  catch { return Response.json({ error: 'Search is unavailable. Check that the local dataset was imported, then retry.' }, { status: 503, headers }); }
}
