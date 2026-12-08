import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {EXAMPLES} from '../src/domain/examples';
import type {SearchResponse} from '../src/domain/search';
async function main(){
 const base='https://ava-delta-network.vercel.app';const password=(await readFile('output/deployment/access.txt','utf8')).match(/^Password: (.+)$/m)![1];
 const directory='output/evaluation/hosted';await mkdir(directory,{recursive:true});const results:SearchResponse[]=[];
 for(const [i,e] of EXAMPLES.entries()){
  const response=await fetch(`${base}/api/search`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Basic ${Buffer.from(`delta:${password}`).toString('base64')}`},body:JSON.stringify({query:e.query,requesterId:'lerato',referenceDate:'2026-12-08'})});
  if(!response.ok)throw new Error(`Hosted search ${i+1}: HTTP ${response.status}`);const result=await response.json() as SearchResponse;results.push(result);await writeFile(`${directory}/query-${i+1}.json`,JSON.stringify(result,null,2));console.log(`${i+1}: ${result.execution.mode}`);if(result.execution.mode!=='semantic')throw new Error(`Hosted search ${i+1} degraded`);
 }
 await writeFile(`${directory}/results.json`,JSON.stringify(results,null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
