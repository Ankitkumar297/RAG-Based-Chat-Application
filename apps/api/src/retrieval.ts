import {pool} from './db.js';
import {LOCAL_EMBED_MODEL} from './local-embeddings.js';

export type Source={id:string;version_id:string;content:string;page:number;document_id:string;name:string;version:number;score:number};
const stopWords=new Set(['what','when','where','which','with','from','that','this','were','was','the','and','for','how','did','does','according','report','million','millions']);
export function lexicalQuery(question:string){const words=question.toLowerCase().match(/[a-z0-9]+/g)||[];return [...new Set(words.filter(w=>(w.length>2||/^\d+$/.test(w))&&!stopWords.has(w)))].slice(0,16).join(' | ')}

export async function hasCompleteGeminiEmbeddings(userId:string,documentIds:string[]):Promise<boolean>{
  const q=await pool.query(`SELECT NOT EXISTS(SELECT 1 FROM documents d JOIN chunks c ON c.version_id=d.active_version_id
    WHERE d.user_id=$1 AND d.id=ANY($2::uuid[]) AND (c.embedding IS NULL OR c.embedding_model<>'gemini-embedding-001')) AS complete`,[userId,documentIds]);
  return q.rows[0]?.complete===true;
}

export async function retrieve(userId:string,documentIds:string[],question:string,vector:number[],model:'gemini'|'local'='gemini'):Promise<Source[]>{const query=lexicalQuery(question);const local=model==='local';const sql=`
WITH eligible AS MATERIALIZED (
  SELECT c.id,c.version_id,c.content,c.page,${local?'le.embedding':'c.embedding'} AS embedding,c.search,d.id AS document_id,
         coalesce(v.original_name,d.name) AS name,v.version
  FROM chunks c JOIN document_versions v ON v.id=c.version_id
  JOIN documents d ON d.active_version_id=v.id
  ${local?'LEFT JOIN chunk_local_embeddings le ON le.chunk_id=c.id AND le.model=$5':''}
  WHERE d.user_id=$3 AND d.id=ANY($4::uuid[])
), semantic AS (
  SELECT id,row_number() OVER (ORDER BY embedding <=> $1::vector) AS rank
  FROM eligible WHERE embedding IS NOT NULL ORDER BY embedding <=> $1::vector LIMIT 6
), lexical AS (
  SELECT id,row_number() OVER (ORDER BY ts_rank_cd(search,to_tsquery('english',$2)) DESC) AS rank
  FROM eligible WHERE $2<>'' AND search @@ to_tsquery('english',$2)
  ORDER BY ts_rank_cd(search,to_tsquery('english',$2)) DESC LIMIT 6
)
SELECT e.id,e.version_id,e.content,e.page,e.document_id,e.name,e.version,
       (coalesce(1.0/(60+s.rank),0)+coalesce(1.0/(60+l.rank),0))::float AS score
FROM (SELECT id FROM semantic UNION SELECT id FROM lexical) ids
JOIN eligible e ON e.id=ids.id
LEFT JOIN semantic s ON s.id=e.id LEFT JOIN lexical l ON l.id=e.id
ORDER BY score DESC LIMIT 8`;
  const result=await pool.query(sql,local?[`[${vector.join(',')}]`,query,userId,documentIds,LOCAL_EMBED_MODEL]:[`[${vector.join(',')}]`,query,userId,documentIds]);
  return result.rows as Source[];
}
