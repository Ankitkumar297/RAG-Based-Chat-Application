import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://localhost:3000/api';
const id=Date.now();
async function request(path,method='GET',body,cookie){const r=await fetch(base+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
const users=[];for(const n of [1,2]){const email=`smoke-${id}-${n}@example.test`;assert.equal((await request('/auth/signup','POST',{email,password:'LongTestPassword123!'})).status,201);const login=await request('/auth/login','POST',{email,password:'LongTestPassword123!'});assert.equal(login.status,200);assert.ok(login.cookie);users.push(login.cookie)}
assert.equal((await request('/documents')).status,401);
const chat=await request('/chats','POST',{title:'Isolation test'},users[0]);assert.equal(chat.status,201);
assert.equal((await request(`/chats/${chat.data.id}`,'GET',undefined,users[1])).status,404);
assert.equal((await request(`/chats/${chat.data.id}/ask`,'POST',{question:'What?',documentIds:['00000000-0000-0000-0000-000000000000']},users[1])).status,404);
assert.equal((await request(`/documents/00000000-0000-0000-0000-000000000000`,'DELETE',undefined,users[1])).status,404);
assert.equal((await request('/auth/me','GET',undefined,users[0])).status,200);
console.log('Smoke passed: signup, login, authentication, cross-user chat and document access.');
const stream='BT /F1 12 Tf 50 700 Td (Synthetic revenue 42) Tj ET';const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];let pdf='%PDF-1.4\n';const offsets=[];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(pdf));pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`}const start=Buffer.byteLength(pdf);pdf+=`xref\n0 6\n0000000000 65535 f \n`;for(const offset of offsets)pdf+=`${String(offset).padStart(10,'0')} 00000 n \n`;pdf+=`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
const form=new FormData();form.append('file',new Blob([pdf],{type:'application/pdf'}),'synthetic.pdf');const uploaded=await fetch(base+'/documents',{method:'POST',headers:{cookie:users[0]},body:form});assert.equal(uploaded.status,202);const doc=await uploaded.json();assert.equal((await request(`/documents/${doc.documentId}/versions/${doc.versionId}/file`,'GET',undefined,users[1])).status,404);
const docs=await request('/documents','GET',undefined,users[0]);assert.ok(docs.data.some(d=>d.id===doc.documentId));assert.equal((await request(`/documents/${doc.documentId}`,'DELETE',undefined,users[0])).status,200);assert.equal((await request(`/documents/${doc.documentId}/versions/${doc.versionId}/file`,'GET',undefined,users[0])).status,404);
console.log('Smoke passed: PDF upload, owner isolation, deletion and post-deletion file denial.');
