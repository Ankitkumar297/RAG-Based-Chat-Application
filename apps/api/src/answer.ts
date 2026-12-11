import type {Pool} from 'pg';
import type {Source} from './retrieval.js';
import {AIProviderError} from './ai.js';
import {LOCAL_EMBED_MODEL} from './local-embeddings.js';

export type AnswerResult={answer:string;citations:number[];kind:string;provider?:string;model?:string};
export const insufficient=():AnswerResult=>({answer:"I couldn't find enough information in your selected documents to answer this question reliably.",citations:[],kind:'insufficient'});
type Dependencies={
  pool:Pick<Pool,'query'|'connect'>;
  embed:(text:string,signal?:AbortSignal)=>Promise<number[]>;
  embedLocal?:(text:string,signal?:AbortSignal)=>Promise<number[]>;
  ensureLocal?:(userId:string,documentIds:string[],signal?:AbortSignal)=>Promise<void>;
  hasCompleteGemini?:(userId:string,documentIds:string[])=>Promise<boolean>;
  retrieve:(userId:string,documentIds:string[],question:string,vector:number[],model?:'gemini'|'local')=>Promise<Source[]>;
  generate:(question:string,sources:Source[],signal?:AbortSignal,allowExternal?:boolean)=>Promise<AnswerResult>;
  verify:(question:string,answer:string,kind:string,passages:string[],signal?:AbortSignal,allowExternal?:boolean)=>Promise<boolean>;
};

export async function answerQuestion(deps:Dependencies,userId:string,chatId:string,question:string,documentIds:string[],signal?:AbortSignal,allowExternal=false){
  const ensureActive=()=>{if(signal?.aborted)throw new AIProviderError('Answer timed out; please retry.',504)};
  ensureActive();
  const expected=new Set(documentIds);
  const docs=await deps.pool.query('SELECT id,active_version_id FROM documents WHERE id=ANY($1::uuid[]) AND user_id=$2 AND active_version_id IS NOT NULL',[documentIds,userId]);
  if(docs.rowCount!==expected.size)return {status:400,data:{error:'Select ready documents you own'}};
  const selectedVersions=new Map<string,string>(docs.rows.map(d=>[d.id,d.active_version_id]));
  let model:'gemini'|'local'='gemini';
  let vector:number[]|undefined;
  const complete=deps.hasCompleteGemini?await deps.hasCompleteGemini(userId,documentIds):true;
  if(complete){
    try{vector=await deps.embed(question,signal)}catch(e){
      if(!deps.embedLocal||!deps.ensureLocal||!(e instanceof AIProviderError||e instanceof Error&&e.message==='AI provider is not configured'))throw e;
      model='local';
    }
  }else model='local';
  if(model==='local'){
    if(!deps.embedLocal||!deps.ensureLocal)throw new AIProviderError('Local embedding fallback is unavailable.',503);
    await deps.ensureLocal(userId,documentIds,signal);
    vector=await deps.embedLocal(question,signal);
  }
  ensureActive();
  const sources=await deps.retrieve(userId,documentIds,question,vector!,model);
  ensureActive();
  let result=insufficient();
  if(sources.length){
    const generated=await deps.generate(question,sources,signal,allowExternal);
    ensureActive();
    if(generated.kind==='insufficient')result={...insufficient(),provider:generated.provider,model:generated.model};
    else if(generated.citations.length&&generated.citations.every(i=>Number.isInteger(i)&&i>=0&&i<sources.length)){
      const passages=[...new Set(generated.citations)].map(i=>sources[i].content);
      if(await deps.verify(question,generated.answer,generated.kind,passages,signal,allowExternal))result=generated;
      ensureActive();
    }
  }
  const client=await deps.pool.connect();
  try{
    await client.query('BEGIN');
    const current=await client.query('SELECT id,active_version_id FROM documents WHERE user_id=$1 AND id=ANY($2::uuid[]) FOR SHARE',[userId,documentIds]);
    if(current.rowCount!==expected.size||current.rows.some(d=>selectedVersions.get(d.id)!==d.active_version_id)||sources.some(s=>!current.rows.some(d=>d.id===s.document_id&&d.active_version_id===s.version_id))){
      await client.query('ROLLBACK');
      return {status:409,data:{error:'Selected documents changed; retry your question'}};
    }
    ensureActive();
    await client.query('INSERT INTO messages(chat_id,role,content) VALUES($1,$2,$3)',[chatId,'user',question]);
    const msg=(await client.query('INSERT INTO messages(chat_id,role,content,provider,model,embedding_model) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',[chatId,'assistant',result.answer,result.provider||null,result.model||null,model==='local'?LOCAL_EMBED_MODEL:'gemini-embedding-001'])).rows[0];
    const citations=[];
    for(const i of result.citations){
      const s=sources[i];
      await client.query('INSERT INTO citations(message_id,chunk_id,document_id,version,page,excerpt) VALUES($1,$2,$3,$4,$5,$6)',[msg.id,s.id,s.document_id,s.version,s.page,s.content]);
      citations.push({documentId:s.document_id,documentName:s.name,version:s.version,page:s.page,excerpt:s.content});
    }
    await client.query('COMMIT');
    return {status:200,data:{answer:result.answer,kind:result.kind,citations,provider:result.provider,model:result.model,embeddingModel:model==='local'?LOCAL_EMBED_MODEL:'gemini-embedding-001'}};
  }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
}
