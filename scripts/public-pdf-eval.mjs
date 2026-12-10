import fs from 'node:fs/promises';
import path from 'node:path';

const base=process.env.BASE_URL||'http://localhost:3000/api';
const source='https://www.unicef.org/media/172241/file/unicef-annual-report-2024-en.pdf';
const fixture=path.resolve('eval/external/unicef-annual-report-2024.pdf');
const output=path.resolve('eval/public-results.json');
const result={runAt:new Date().toISOString(),source,checks:[],error:null};
async function req(route,method='GET',body,cookie){const r=await fetch(base+route,{method,headers:{...(body&&!(body instanceof FormData)?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined});let data;try{data=await r.json()}catch{data=null}return {status:r.status,data,cookie:r.headers.get('set-cookie')?.split(';')[0]}}
function check(name,expected,r,marker){const citation=r.data?.citations?.find(c=>c.page===45&&c.excerpt?.replaceAll(',','').includes(marker.replaceAll(',','')));const pass=r.status===200&&r.data.answer?.replaceAll(',','').includes(marker.replaceAll(',',''))&&!!citation;result.checks.push({name,expected,status:r.status,answer:r.data?.answer,kind:r.data?.kind,citation,pass});console.log(pass?'PASS':'FAIL',name,r.data?.answer||r.data?.error||r.status)}
try{
  await fs.mkdir(path.dirname(fixture),{recursive:true});
  try{await fs.access(fixture)}catch{const download=await fetch(source);if(!download.ok)throw Error(`Download ${download.status}`);await fs.writeFile(fixture,Buffer.from(await download.arrayBuffer()))}
  const email=`rag-public-${Date.now()}@example.test`,password='SyntheticEvaluationPassword123!';
  let r=await req('/auth/signup','POST',{email,password});if(r.status!==201)throw Error(`Signup ${r.status}`);
  r=await req('/auth/login','POST',{email,password});if(r.status!==200)throw Error(`Login ${r.status}`);const cookie=r.cookie;
  r=await req('/chats','POST',{title:'Public PDF evaluation'},cookie);const chatId=r.data.id;
  const form=new FormData();form.append('file',new Blob([await fs.readFile(fixture)],{type:'application/pdf'}),'unicef-annual-report-2024.pdf');
  r=await req('/documents','POST',form,cookie);if(r.status!==202)throw Error(`Upload ${r.status}: ${JSON.stringify(r.data)}`);const doc=r.data;result.document=doc;console.log('Uploaded public PDF',doc.documentId);
  const until=Date.now()+420000;let version;
  while(Date.now()<until){const list=await req('/documents','GET',undefined,cookie);version=list.data.find(x=>x.id===doc.documentId)?.versions.find(x=>x.id===doc.versionId);if(version?.status==='ready')break;if(version?.status==='failed')throw Error(`Indexing failed: ${version.error}`);await new Promise(r=>setTimeout(r,5000))}
  if(version?.status!=='ready')throw Error('Indexing timed out');result.pages=version.pageCount;console.log('Indexed',version.pageCount,'pages');
  r=await req(`/chats/${chatId}/ask`,'POST',{question:'According to the UNICEF Annual Report 2024, what was total revenue in 2024 in US$ millions?',documentIds:[doc.documentId]},cookie);
  check('2024 total revenue','8,612 million, PDF page 45',r,'8,612');
  r=await req(`/chats/${chatId}/ask`,'POST',{question:'According to the UNICEF Annual Report 2024, what was total expenditure in 2024 in US$ millions?',documentIds:[doc.documentId]},cookie);
  check('2024 total expenditure','8,099 million, PDF page 45',r,'8,099');
}catch(e){result.error=e instanceof Error?e.message:String(e);console.error('PUBLIC PDF EVALUATION STOPPED',result.error)}
await fs.writeFile(output,JSON.stringify(result,null,2)+'\n');
console.log('Public PDF checks',result.checks.filter(x=>x.pass).length,'/',result.checks.length);
if(result.error||result.checks.some(x=>!x.pass))process.exitCode=1;
