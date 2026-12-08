import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Network } from '../../domain/network';
import { configuredModel } from '../ai/provider';
import { createSearch } from './search';
import { cacheSearch } from './cache';
let cached: Promise<ReturnType<typeof createSearch>> | undefined;
let cachedNetwork: Promise<Network> | undefined;
async function readNetwork(): Promise<Network> {
  const raw = JSON.parse(await readFile(join(process.cwd(), 'data', 'network.json'), 'utf8'));
  if (raw.version !== 1 || !Array.isArray(raw.people) || !Array.isArray(raw.relationships) || !raw.evidence) throw new Error('Unsupported normalized dataset. Run npm run import.');
  return raw as Network;
}
export function loadNetwork(): Promise<Network> {
  cachedNetwork ??= readNetwork().catch(e => { cachedNetwork = undefined; throw e; });
  return cachedNetwork;
}
export function getSearch() {
  cached ??= loadNetwork().then(n => cacheSearch(createSearch(n, configuredModel(), process.env.OPENAI_API_KEY ? 'not_enabled' : 'missing_credentials'))).catch(e => { cached = undefined; throw e; });
  return cached;
}
