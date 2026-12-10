import {execFileSync} from 'node:child_process';
const base='http://localhost:3000/api';
function db(sql){return execFileSync('docker',['compose','exec','-T','db','psql','-U','virallens','-d','virallens','-t','-A','-c',sql],{encoding:'utf8'}).trim()}
async function call(route,options={}){const r=await fetch(base+route,{...options,headers:{...(options.body?{'content-type':'application/json'}:{}),...(options.cookie?{cookie:options.cookie}:{})}});return {status:r.status,data:await r.json().catch(()=>null),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
async function ready(cookie,documentId,versionId){for(let i=0;i<90;i++){const response=await call('/documents',{cookie}).catch(()=>({data:null}));const document=response.data?.find(x=>x.id===documentId);const version=document?.versions?.find(x=>x.id===versionId);if(version?.status==='ready')return version;if(version?.status==='failed')throw Error(version.error);await new Promise(r=>setTimeout(r,1000))}throw Error('recovery timeout')}
const [versionId,documentId,email]=db("SELECT v.id||'|'||d.id||'|'||u.email FROM document_versions v JOIN documents d ON d.id=v.document_id JOIN users u ON u.id=d.user_id WHERE v.original_name='orion-scanned.pdf' AND v.status='ready' ORDER BY v.created_at DESC LIMIT 1").split('|');
if(!versionId)throw Error('No ready synthetic OCR fixture found; run scripts/ocr-eval.mjs first');
const login=await call('/auth/login',{method:'POST',body:JSON.stringify({email,password:'SyntheticEvaluationPassword123!'})});if(login.status!==200)throw Error('login failed');const cookie=login.cookie;
const before=Number(db(`SELECT count(*) FROM chunks WHERE version_id='${versionId}'`));
db(`UPDATE document_versions SET status='processing' WHERE id='${versionId}'`);
execFileSync('docker',['compose','restart','api'],{stdio:'ignore'});
await ready(cookie,documentId,versionId);
const recovered=Number(db(`SELECT count(*) FROM chunks WHERE version_id='${versionId}'`));
console.log(recovered===before?'PASS':'FAIL','restart recovers persisted job without duplicate chunks',{before,recovered});
db(`UPDATE document_versions SET status='failed',error='Synthetic retry test' WHERE id='${versionId}'`);
const retry=await call(`/documents/${documentId}/versions/${versionId}/retry`,{method:'POST',cookie});
await ready(cookie,documentId,versionId);
const retried=Number(db(`SELECT count(*) FROM chunks WHERE version_id='${versionId}'`));
console.log(retry.status===202&&retried===before?'PASS':'FAIL','failed job retry is idempotent',{retryStatus:retry.status,before,retried});
if(recovered!==before||retry.status!==202||retried!==before)process.exitCode=1;
