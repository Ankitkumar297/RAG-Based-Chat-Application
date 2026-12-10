import fs from 'node:fs/promises';
const base='http://localhost:3000/api';
const email=`proxy-upload-${Date.now()}@example.test`,password='SyntheticEvaluationPassword123!';
async function call(route,options={}){const r=await fetch(base+route,options);return {status:r.status,data:await r.json().catch(()=>null),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
await call('/auth/signup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})});
const login=await call('/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})});if(login.status!==200)throw Error('login failed');
const file=await fs.readFile('eval/external/unicef-annual-report-2024.pdf');const form=new FormData();form.append('file',new Blob([file],{type:'application/pdf'}),'unicef-annual-report-2024.pdf');
const uploaded=await call('/documents',{method:'POST',headers:{cookie:login.cookie},body:form});
if(uploaded.status!==202)throw Error(`upload failed: ${uploaded.status} ${JSON.stringify(uploaded.data)}`);
const deleted=await call(`/documents/${uploaded.data.documentId}`,{method:'DELETE',headers:{cookie:login.cookie}});
console.log(deleted.status===200?'PASS':'FAIL','12 MB PDF through Next route and immediate deletion',{bytes:file.length,uploadStatus:uploaded.status,deleteStatus:deleted.status});
if(deleted.status!==200)process.exitCode=1;
