import fs from 'node:fs/promises';
const base='http://localhost:3000/api';
const stamp=Date.now();
const checks=[];const check=(name,pass,detail)=>{checks.push({name,pass,detail});console.log(pass?'PASS':'FAIL',name,JSON.stringify(detail))};
async function request(route,{method='GET',body,cookie,form}={}){const r=await fetch(base+route,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},body:form|| (body?JSON.stringify(body):undefined)});return {status:r.status,data:await r.json().catch(()=>null),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
async function upload(cookie,name){const form=new FormData();form.append('file',new Blob([await fs.readFile(`eval/fixtures/${name}`)],{type:'application/pdf'}),name);const r=await request('/documents',{method:'POST',cookie,form});if(r.status!==202)throw Error(`upload ${name}: ${r.status}`);return r.data}
async function ready(cookie,id,versionId){for(let i=0;i<180;i++){const r=await request('/documents',{cookie}).catch(()=>({data:null}));const d=r.data?.find(x=>x.id===id);const v=d?.versions?.find(x=>x.id===versionId);if(v?.status==='ready'&&d.active_version_id===versionId)return v;if(v?.status==='failed')throw Error(`processing failed: ${v.error}`);await new Promise(r=>setTimeout(r,1000))}throw Error('processing timeout')}
const email=`ocr-durable-${stamp}@example.test`,password='SyntheticEvaluationPassword123!';await request('/auth/signup',{method:'POST',body:{email,password}});const login=await request('/auth/login',{method:'POST',body:{email,password}});if(login.status!==200)throw Error('login failed');const cookie=login.cookie;
const scanned=await upload(cookie,'orion-scanned.pdf');const scannedVersion=await ready(cookie,scanned.documentId,scanned.versionId);
check('image-only PDF OCR page count',scannedVersion.ocrPageCount===1&&scannedVersion.pageCount===1,scannedVersion);
const chat=(await request('/chats',{method:'POST',cookie,body:{title:'OCR evaluation'}})).data.id;
const answer=await request(`/chats/${chat}/ask`,{method:'POST',cookie,body:{question:'After how many days does the emergency access code expire?',documentIds:[scanned.documentId]}});
check('live Gemini answer from OCR page',answer.status===200&&/47 days/i.test(answer.data?.answer)&&answer.data.citations?.some(c=>c.page===1&&c.excerpt.includes('47 days')),answer);
if(checks.some(x=>!x.pass))process.exitCode=1;
