import type { SearchRequest, SearchResponse } from '../../domain/search';
// Process-local and dataset-scoped: rebuilding the search service clears this cache.
export function cacheSearch(run: (request: SearchRequest) => Promise<SearchResponse>, ttlMs = 10 * 60_000) {
  const completed = new Map<string, { expires: number; response: SearchResponse }>();
  const pending = new Map<string, Promise<SearchResponse>>();
  return async (request: SearchRequest): Promise<SearchResponse> => {
    const key = JSON.stringify([request.query.trim(), request.requesterId, request.referenceDate]);
    const found = completed.get(key);
    if (found && found.expires > Date.now()) return { ...found.response, metadata: { ...found.response.metadata, cacheHit: true } };
    if (pending.has(key)) return pending.get(key)!;
    const task = run(request).then(response => {
      // Never cache provider failures: retry must be able to recover.
      if (response.execution.mode === 'semantic') {
        if (completed.size >= 32) completed.delete(completed.keys().next().value!);
        completed.set(key, { response, expires: Date.now() + ttlMs });
      }
      return response;
    }).finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  };
}
