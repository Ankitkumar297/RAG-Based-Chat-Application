import {pipeline,env} from '@huggingface/transformers';
import path from 'node:path';
import {pool} from './db.js';

export const LOCAL_EMBED_MODEL='Xenova/all-MiniLM-L6-v2@q8';
const modelName='Xenova/all-MiniLM-L6-v2';
env.cacheDir=process.env.LOCAL_EMBED_CACHE_DIR||path.resolve('.model-cache');
env.allowRemoteModels=process.env.LOCAL_EMBED_OFFLINE!=='1';
let encoderPromise:ReturnType<typeof pipeline<'feature-extraction'>>|undefined;
function encoder(){return encoderPromise??=pipeline('feature-extraction',modelName,{dtype:'q8'})}
function check(signal?:AbortSignal){if(signal?.aborted)throw new Error('Local embedding request timed out')}

export async function localEmbedMany(texts:string[],signal?:AbortSignal):Promise<number[][]>{
  if(!texts.length)return [];
  check(signal);
  const embedder=await encoder();
  const results:number[][]=[];
  for(let offset=0;offset<texts.length;offset+=8){
    check(signal);
    const batch=texts.slice(offset,offset+8);
    const tensor=await embedder(batch,{pooling:'mean',normalize:true});
    check(signal);
    if(tensor.dims.length!==2||tensor.dims[0]!==batch.length||tensor.dims[1]!==384)throw new Error('Invalid local embedding shape');
    const values=Array.from(tensor.data,Number);
    for(let i=0;i<batch.length;i++)results.push(values.slice(i*384,(i+1)*384));
  }
  return results;
}

export async function ensureLocalEmbeddings(userId:string,documentIds:string[],signal?:AbortSignal){
  const missing=await pool.query(`SELECT c.id,c.content FROM documents d JOIN chunks c ON c.version_id=d.active_version_id
    LEFT JOIN chunk_local_embeddings le ON le.chunk_id=c.id AND le.model=$3
    WHERE d.user_id=$1 AND d.id=ANY($2::uuid[]) AND le.chunk_id IS NULL ORDER BY c.id`,[userId,documentIds,LOCAL_EMBED_MODEL]);
  for(let offset=0;offset<missing.rows.length;offset+=8){
    check(signal);
    const batch=missing.rows.slice(offset,offset+8) as {id:string;content:string}[];
    const vectors=await localEmbedMany(batch.map(x=>x.content),signal);
    for(let i=0;i<batch.length;i++){
      check(signal);
      await pool.query(`INSERT INTO chunk_local_embeddings(chunk_id,model,embedding)
        SELECT c.id,$2,$3::vector FROM chunks c WHERE c.id=$1
        ON CONFLICT (chunk_id) DO UPDATE SET model=EXCLUDED.model,embedding=EXCLUDED.embedding
        WHERE chunk_local_embeddings.model<>EXCLUDED.model`,[batch[i].id,LOCAL_EMBED_MODEL,`[${vectors[i].join(',')}]`]);
    }
  }
  check(signal);
}
