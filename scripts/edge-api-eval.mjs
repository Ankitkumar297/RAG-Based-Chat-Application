import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';

const base='http://localhost:3000/api';
const stamp=Date.now();
const password='SyntheticEvaluationPassword123!';
const checks=[];
const check=(name,pass,actual)=>{checks.push({name,status:pass?'PASS':'FAIL',actual});console.log(pass?'PASS':'FAIL',name,JSON.stringify(actual))};
async function call(route,{method='GET',body,cookie,form}={}){const r=await fetch(base+route,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},body:form??(body?JSON.stringify(body):undefined)});return {status:r.status,data:await r.json().catch(()=>null),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
async function account(n){const email=`edge-${stamp}-${n}@example.test`;const sign=await call('/auth/signup',{method:'POST',body:{email,password}});if(sign.status!==201)throw Error('signup failed');const login=await call('/auth/login',{method:'POST',body:{email,password}});if(login.status!==200)throw Error('login failed');return login.cookie}
async function upload(cookie,buffer,name='edge.pdf',mime='application/pdf',documentId){const form=new FormData();form.append('file',new Blob([buffer],{type:mime}),name);if(documentId)form.append('documentId',documentId);return call('/documents',{method:'POST',cookie,form})}
async function wait(cookie,id,versionId){for(let n=0;n<60;n++){const doc=(await call('/documents',{cookie})).data.find(x=>x.id===id);const version=doc?.versions.find(x=>x.id===versionId);if(version?.status==='ready'||version?.status==='failed')return {doc,version};await new Promise(r=>setTimeout(r,1000))}throw Error('processing timeout')}
function db(sql){return execFileSync('docker',['compose','exec','-T','db','psql','-U','virallens','-d','virallens','-t','-A','-c',sql],{encoding:'utf8'}).trim()}
function fileExists(id){try{execFileSync('docker',['compose','exec','-T','api','test','-e',`/data/uploads/${id}.pdf`],{stdio:'ignore'});return true}catch{return false}}

const a=await account('a'),b=await account('b');
const pdf=await fs.readFile('eval/fixtures/orion-policy-v1.pdf');
const empty=await upload(a,Buffer.alloc(0));check('empty upload rejected',empty.status===400,empty.status);
const wrongType=await upload(a,pdf,'renamed.pdf','text/plain');check('fake PDF MIME rejected',wrongType.status===400,wrongType.status);
const wrongSignature=await upload(a,Buffer.from('not a PDF'),'renamed.pdf');check('fake PDF signature rejected',wrongSignature.status===400,wrongSignature.status);
const malformed=await upload(a,Buffer.from('%PDF-1.4\ninvalid'), 'broken.pdf');const broken=malformed.status===202?await wait(a,malformed.data.documentId,malformed.data.versionId):null;check('corrupt PDF never becomes ready',malformed.status===202&&broken?.version.status==='failed'&&!broken.doc.active_version_id,{upload:malformed.status,status:broken?.version.status});
const first=await upload(a,pdf,'same.pdf');const second=await upload(a,pdf,'same.pdf');const ready1=await wait(a,first.data.documentId,first.data.versionId);const ready2=await wait(a,second.data.documentId,second.data.versionId);check('identical filenames create independent documents',first.status===202&&second.status===202&&first.data.documentId!==second.data.documentId&&ready1.version.status==='ready'&&ready2.version.status==='ready',{first:first.status,second:second.status,idsDiffer:first.data.documentId!==second.data.documentId});
const id=first.data.documentId,versionId=first.data.versionId;
const foreignFile=await call(`/documents/${id}/versions/${versionId}/file`,{cookie:b});check('foreign PDF URL denied',foreignFile.status===404,foreignFile.status);
const foreignSuggestions=await call(`/documents/${id}/suggestions`,{cookie:b});check('foreign suggestions denied',foreignSuggestions.status===404,foreignSuggestions.status);
const foreignRetry=await call(`/documents/${id}/versions/${versionId}/retry`,{method:'POST',cookie:b});check('foreign version retry denied',foreignRetry.status===404,foreignRetry.status);
const foreignReplace=await upload(b,pdf,'foreign.pdf','application/pdf',id);check('foreign replacement denied',foreignReplace.status===404,foreignReplace.status);
const chat=(await call('/chats',{method:'POST',cookie:a,body:{title:'edge isolation'}})).data.id;
const foreignChat=await call(`/chats/${chat}`,{cookie:b});check('foreign chat denied',foreignChat.status===404,foreignChat.status);
const foreignAsk=await call(`/chats/${chat}/ask`,{method:'POST',cookie:b,body:{question:'What is annual leave?',documentIds:[id]}});check('foreign chat ask denied',foreignAsk.status===404,foreignAsk.status);
const bChat=(await call('/chats',{method:'POST',cookie:b,body:{title:'foreign document check'}})).data.id;
const invalidDoc=await call(`/chats/${bChat}/ask`,{method:'POST',cookie:b,body:{question:'What is annual leave?',documentIds:[id]}});check('cross-user retrieval rejects foreign document ID',invalidDoc.status===400,invalidDoc.status);
const noCookie=await call(`/documents/${id}/versions/${versionId}/file`);check('unauthenticated PDF URL denied',noCookie.status===401,noCookie.status);
const logout=await call('/auth/logout',{method:'POST',cookie:b});const expired=await call('/documents',{cookie:b});check('logged-out session is rejected',logout.status===200&&expired.status===401,{logout:logout.status,after:expired.status});
const removed=await call(`/documents/${id}`,{method:'DELETE',cookie:a});const repeated=await call(`/documents/${id}`,{method:'DELETE',cookie:a});const oldFile=await call(`/documents/${id}/versions/${versionId}/file`,{cookie:a});const count=db(`SELECT (SELECT count(*) FROM documents WHERE id='${id}') || ',' || (SELECT count(*) FROM document_versions WHERE document_id='${id}') || ',' || (SELECT count(*) FROM chunks WHERE version_id='${versionId}') || ',' || (SELECT count(*) FROM chunk_local_embeddings WHERE chunk_id IN (SELECT id FROM chunks WHERE version_id='${versionId}'))`);check('deletion removes database rows and file',removed.status===200&&count==='0,0,0,0'&&!fileExists(versionId),{status:removed.status,counts:count,fileExists:fileExists(versionId)});check('repeat deletion and old URL denied',repeated.status===404&&oldFile.status===404,{repeat:repeated.status,file:oldFile.status});
for(const item of [malformed,second])if(item.status===202)await call(`/documents/${item.data.documentId}`,{method:'DELETE',cookie:a});
await fs.writeFile('eval/edge-api-results.json',JSON.stringify({runAt:new Date().toISOString(),checks},null,2)+'\n');
console.log(`Edge API: ${checks.filter(x=>x.status==='PASS').length}/${checks.length} passed`);
if(checks.some(x=>x.status==='FAIL'))process.exitCode=1;
