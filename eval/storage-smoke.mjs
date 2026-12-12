import {readFile,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

const base=process.env.SMOKE_BASE||'http://localhost:4001';
const email=`deploy-${randomUUID()}@example.test`;
const password='DisposableTestPassword123!';
async function json(path,init={}){const response=await fetch(base+path,init);const body=await response.json().catch(()=>null);if(!response.ok)throw new Error(`${path}: ${response.status} ${JSON.stringify(body)}`);return {response,body};}
await json('/auth/signup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})});
const login=await json('/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})});
const cookie=login.response.headers.get('set-cookie').split(';')[0];
const file=process.env.SMOKE_PDF||'eval/fixtures/orion-policy-v1.pdf';
const pdf=await readFile(file);
const form=new FormData();form.set('file',new Blob([pdf],{type:'application/pdf'}),file.split(/[\\/]/).at(-1));
const uploaded=await json('/documents',{method:'POST',headers:{cookie},body:form});
const {documentId,versionId}=uploaded.body;
console.log('UPLOAD',uploaded.response.status,documentId,versionId);
let status='processing';
for(let i=0;i<45;i++){await new Promise(resolve=>setTimeout(resolve,1000));const docs=(await json('/documents',{headers:{cookie}})).body;status=docs.find(d=>d.id===documentId)?.versions?.[0]?.status;if(status!=='processing')break;}
console.log('PROCESSING',status);
const preview=await fetch(`${base}/documents/${documentId}/versions/${versionId}/file`,{headers:{cookie}});
const previewBytes=Buffer.from(await preview.arrayBuffer());
console.log('PREVIEW',preview.status,previewBytes.equals(pdf),previewBytes.length);
if(process.env.SMOKE_PERSIST_STATE){
  await writeFile(process.env.SMOKE_PERSIST_STATE,JSON.stringify({base,email,password,documentId,versionId,file}));
  console.log('PERSISTENCE_PHASE_ONE',status,previewBytes.equals(pdf));
  if(status!=='ready'||!previewBytes.equals(pdf))process.exitCode=1;
  process.exit();
}
const deletion=await json(`/documents/${documentId}`,{method:'DELETE',headers:{cookie}});
const gone=await fetch(`${base}/documents/${documentId}/versions/${versionId}/file`,{headers:{cookie}});
console.log('DELETE',deletion.body.ok,deletion.body.fileCleanupPending,'PREVIEW_AFTER_DELETE',gone.status);
if(status!=='ready'||!previewBytes.equals(pdf)||gone.status!==404)process.exitCode=1;
