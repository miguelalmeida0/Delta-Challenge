import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readSources } from '../src/server/ingestion/readers';
import { normalize } from '../src/server/ingestion/normalize';
async function main() {
  const { records, skippedMessages } = await readSources(resolve(process.argv[2] ?? 'data/raw'));
  const network = normalize(records, skippedMessages);
  await mkdir('data', { recursive: true }); await mkdir('output/evaluation', { recursive: true });
  await writeFile('data/network.json', JSON.stringify(network));
  await writeFile('output/evaluation/import-diagnostics.json', JSON.stringify(network.diagnostics, null, 2));
  console.log(JSON.stringify(network.diagnostics, null, 2));
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
