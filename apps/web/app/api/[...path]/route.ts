import type {NextRequest} from 'next/server';

export const runtime='nodejs';
export const dynamic='force-dynamic';

async function forward(request:NextRequest,context:{params:Promise<{path:string[]}>}){
  const {path}=await context.params;
  const incoming=new URL(request.url);
  const target=`${process.env.API_INTERNAL_URL||'http://localhost:4000'}/${path.map(encodeURIComponent).join('/')}${incoming.search}`;
  const headers=new Headers(request.headers);
  for(const name of ['host','connection','content-length','accept-encoding'])headers.delete(name);
  try{
    const body=['GET','HEAD'].includes(request.method)?undefined:await request.arrayBuffer();
    const upstream=await fetch(target,{method:request.method,headers,body,cache:'no-store',signal:AbortSignal.timeout(70000)});
    const responseHeaders=new Headers(upstream.headers);
    responseHeaders.delete('content-encoding');
    responseHeaders.delete('transfer-encoding');
    responseHeaders.set('cache-control','no-store');
    return new Response(upstream.body,{status:upstream.status,headers:responseHeaders});
  }catch(e){const timeout=e instanceof Error&&(e.name==='TimeoutError'||e.name==='AbortError');return Response.json({error:timeout?'Request timed out. Please retry.':'API unavailable. Please retry.'},{status:timeout?504:502})}
}
export {forward as GET,forward as POST,forward as DELETE,forward as HEAD};
