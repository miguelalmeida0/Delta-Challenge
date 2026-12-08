import { mkdir, writeFile } from 'node:fs/promises';
import { EXAMPLES } from '../src/domain/examples';
import { REFERENCE_DATE } from '../src/domain/network';
import { getSearch } from '../src/server/search/load';
import { loadEnvFile } from 'node:process';
async function main() {
  try { loadEnvFile('.env.local'); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; }
  const search = process.env.AVA_EVALUATE_URL ? async (input: Parameters<Awaited<ReturnType<typeof getSearch>>>[0]) => {
    const response = await fetch(`${process.env.AVA_EVALUATE_URL}/api/search`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    if (!response.ok) throw new Error(`Evaluation endpoint returned ${response.status}`);
    return response.json() as Promise<import('../src/domain/search').SearchResponse>;
  } : await getSearch();
  const directory = process.argv[2] || 'output/evaluation';
  await mkdir(directory, { recursive: true });
  const outputs = [];
  for (const [i, example] of EXAMPLES.entries()) {
    const result = await search({ query: example.query, requesterId: 'lerato', referenceDate: REFERENCE_DATE });
    await writeFile(`${directory}/query-${i + 1}.json`, JSON.stringify(result, null, 2));
    outputs.push(result);
    console.log(`${i + 1}. ${result.execution.mode}: ${[...result.confirmed, ...result.partial].slice(0, 3).map(c => c.person.name).join(', ')}`);
  }
  await writeFile(`${directory}/results.json`, JSON.stringify(outputs, null, 2));
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
