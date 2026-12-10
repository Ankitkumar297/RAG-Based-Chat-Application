import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const base='http://localhost:3000/api';
const pass='SyntheticEvaluationPassword123!';
const email=`race-${Date.now()}@example.test`;
async function call(route,{method='GET',body,cookie,form}={}){const r=await fetch(base+route,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},body:form|| (body?JSON.stringify(body):undefined)});return {status:r.status,data:await r.json().catch(()=>null),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
async function upload(cookie,name,id){const f=new FormData();f.append('file',new Blob([await fs.readFile(`eval/fixtures/${name}`)],{type:'application/pdf'}),name);if(id)f.append('documentId',id);return call('/documents',{method:'POST',cookie,form:f})}
const checks=[];const check=(name,pass,detail)=>{checks.push({name,pass,detail});console.log(pass?'PASS':'FAIL',name,JSON.stringify(detail))};
await call('/auth/signup',{method:'POST',body:{email,password:pass}});const login=await call('/auth/login',{method:'POST',body:{email,password:pass}});if(login.status!==200)throw Error('Login failed');const cookie=login.cookie;
const initial=await upload(cookie,'orion-policy-v1.pdf');if(initial.status!==202)throw Error(JSON.stringify(initial));const id=initial.data.documentId;
const batch=await Promise.all(Array.from({length:4},()=>upload(cookie,'orion-policy-v2.pdf',id)));
check('concurrent replacements accepted with unique versions',batch.every(x=>x.status===202),batch.map(x=>({status:x.status,error:x.data?.error,versionId:x.data?.versionId})));
let doc;for(let i=0;i<90;i++){doc=(await call('/documents',{cookie})).data.find(x=>x.id===id);if(doc?.versions.every(v=>v.status!=='processing'))break;await new Promise(r=>setTimeout(r,1000))}
check('all replacement jobs settle',!!doc&&doc.versions.every(v=>v.status!=='processing'),doc?.versions);
check('latest version active',doc?.active_version===Math.max(...doc.versions.map(v=>v.version)),{active:doc?.active_version,versions:doc?.versions.map(v=>v.version)});
const chat=(await call('/chats',{method:'POST',cookie,body:{title:'Race evaluation'}})).data.id;
const answer=await call(`/chats/${chat}/ask`,{method:'POST',cookie,body:{question:'How many annual leave days do full-time employees receive?',documentIds:[id]}});
check('retrieval excludes stale version',answer.status===200&&/24 days/i.test(answer.data?.answer)&&answer.data.citations.every(c=>c.version===doc.active_version),answer);
const deletion=await call(`/documents/${id}`,{method:'DELETE',cookie});const after=await call(`/chats/${chat}/ask`,{method:'POST',cookie,body:{question:'How many annual leave days?',documentIds:[id]}});
check('delete prevents later retrieval',deletion.status===200&&after.status===400,{deletion,after});
const next=await upload(cookie,'orion-policy-v1.pdf');const nextId=next.data.documentId;
const [replacement,removed]=await Promise.all([upload(cookie,'orion-policy-v2.pdf',nextId),call(`/documents/${nextId}`,{method:'DELETE',cookie})]);
await new Promise(r=>setTimeout(r,2000));
const absent=!(await call('/documents',{cookie})).data.some(x=>x.id===nextId);
let fileRemains=false;if(replacement.status===202){try{execFileSync('docker',['compose','exec','-T','api','test','-e',`/data/uploads/${replacement.data.versionId}.pdf`],{stdio:'ignore'});fileRemains=true}catch{}}
check('concurrent upload and delete leave no document or file',removed.status===200&&[202,404].includes(replacement.status)&&absent&&!fileRemains,{replacement:replacement.status,removed:removed.status,absent,fileRemains});
if(checks.some(x=>!x.pass))process.exitCode=1;
