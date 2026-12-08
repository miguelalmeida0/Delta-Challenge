import test from 'node:test';
import assert from 'node:assert/strict';
import { cacheSearch } from '../src/server/search/cache';
import { createSearch } from '../src/server/search/search';
import { fixtureNetwork } from './fixtures';
const request = { query: 'Python', requesterId: 'lerato' as const, referenceDate: '2026-12-08' };
test('semantic cache reuses verified results and separates requesters', async () => {
  const baseline = await createSearch(fixtureNetwork())(request);
  let calls = 0;
  const search = cacheSearch(async r => { calls++; return { ...baseline, request: r, execution: { mode: 'semantic', provider: 'test-double' } }; });
  await Promise.all([search(request), search(request)]);
  const cached = await search(request);
  assert.equal(calls, 1); assert.equal(cached.metadata.cacheHit, true);
  await search({ ...request, requesterId: 'tom' }); assert.equal(calls, 2);
});
test('degraded results are never cached so retry can recover', async () => {
  let calls = 0; const run = createSearch(fixtureNetwork());
  const search = cacheSearch(async r => { calls++; return run(r); });
  await search(request); await search(request); assert.equal(calls, 2);
});
