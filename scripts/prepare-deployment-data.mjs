// Deployment-only transport: reassemble the private normalized dataset before tracing.
import {existsSync,readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
if(!existsSync('data/network.json')){
 const parts=readdirSync('deployment-data').filter(f=>/^part-\d+\.txt$/.test(f)).sort();
 if(!parts.length)throw new Error('Private deployment dataset is absent.');
 const data=gunzipSync(Buffer.from(parts.map(f=>readFileSync(`deployment-data/${f}`,'utf8')).join(''),'base64'));
 const parsed=JSON.parse(data);if(parsed.version!==1||!Array.isArray(parsed.people))throw new Error('Invalid deployment data.');
 mkdirSync('data',{recursive:true});writeFileSync('data/network.json',data);
}
