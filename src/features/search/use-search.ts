'use client';
import { useEffect, useRef, useState } from 'react';
import { REFERENCE_DATE, type MemberId } from '../../domain/network';
import type { SearchResponse } from '../../domain/search';
export function useSearch() {
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null);
  const sequence = useRef(0); const active = useRef<AbortController | null>(null);
  useEffect(() => () => { sequence.current++; active.current?.abort(); }, []);
  function clear() { sequence.current++; active.current?.abort(); setLoading(false); setResult(null); setError(null); }
  async function search(query: string, requesterId: MemberId) {
    const requestId = ++sequence.current;
    active.current?.abort(); const controller = new AbortController(); active.current = controller;
    setLoading(true); setError(null); setResult(null);
    try {
      const response = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, requesterId, referenceDate: REFERENCE_DATE }), signal: controller.signal });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || 'Search could not finish. Please retry.');
      }
      const data = await response.json() as SearchResponse;
      if (requestId === sequence.current) setResult(data);
    } catch (e) {
      if (requestId === sequence.current && !controller.signal.aborted) setError(e instanceof Error ? e.message : 'Search could not finish. Please retry.');
    } finally { if (requestId === sequence.current) setLoading(false); }
  }
  return { result, loading, error, search, clear };
}
