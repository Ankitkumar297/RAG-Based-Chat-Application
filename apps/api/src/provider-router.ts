export type ProviderName='gemini'|'groq'|'openrouter'|'cloudflare'|'cohere'|'nvidia'|'ollama';
export type GenerationRequest={system:string;prompt:string;schema:Record<string,unknown>;geminiBody:unknown;allowExternal:boolean;nonPrivateTrial?:boolean};
export type GenerationResult={text:string;provider:ProviderName;model:string};
export class ProviderFailure extends Error{constructor(message:string,public readonly status:number,public readonly retryAfterMs=0){super(message)}}
export type ProviderAdapter={name:ProviderName;configured:()=>boolean;discover:(signal:AbortSignal)=>Promise<string>;generate:(model:string,request:GenerationRequest,signal:AbortSignal)=>Promise<string>};
type State={model?:string;modelExpires:number;cooldownUntil:number;failures:number};

function validate(value:unknown,schema:Record<string,unknown>):boolean{
  if(schema.enum&&Array.isArray(schema.enum)&&!schema.enum.includes(value))return false;
  if(schema.type==='object'){
    if(!value||typeof value!=='object'||Array.isArray(value))return false;
    const record=value as Record<string,unknown>;
    const required=Array.isArray(schema.required)?schema.required as string[]:[];
    if(required.some(key=>!(key in record)))return false;
    const properties=schema.properties as Record<string,Record<string,unknown>>|undefined;
    return !properties||Object.entries(properties).every(([key,child])=>!(key in record)||validate(record[key],child));
  }
  if(schema.type==='array')return Array.isArray(value)&&(!schema.items||value.every(x=>validate(x,schema.items as Record<string,unknown>)));
  if(schema.type==='integer')return Number.isInteger(value);
  if(schema.type==='boolean')return typeof value==='boolean';
  if(schema.type==='string')return typeof value==='string';
  return true;
}
function parseJson(text:string,schema:Record<string,unknown>){
  const cleaned=text.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  const parsed=JSON.parse(cleaned) as unknown;
  if(!validate(parsed,schema))throw new ProviderFailure('Provider returned invalid structured JSON',502);
  return JSON.stringify(parsed);
}
export class ProviderRouter{
  private states=new Map<ProviderName,State>();
  constructor(private readonly adapters:ProviderAdapter[],private readonly clock:()=>number=Date.now){}
  reset(){this.states.clear()}
  async route(request:GenerationRequest,outerSignal?:AbortSignal):Promise<GenerationResult>{
    const deadline=AbortSignal.timeout(40000);
    const signal=AbortSignal.any([deadline,...(outerSignal?[outerSignal]:[])]);
    const failures:string[]=[];
    for(const adapter of this.adapters){
      if(signal.aborted)break;
      if(!adapter.configured())continue;
      if(!request.allowExternal&&adapter.name!=='gemini'&&adapter.name!=='ollama')continue;
      if(adapter.name==='nvidia'&&!request.nonPrivateTrial)continue;
      const state=this.states.get(adapter.name)||{modelExpires:0,cooldownUntil:0,failures:0};
      if(state.cooldownUntil>this.clock())continue;
      const attemptSignal=AbortSignal.any([signal,AbortSignal.timeout(10000)]);
      const started=this.clock();
      try{
        if(!state.model||state.modelExpires<=this.clock()){
          state.model=await adapter.discover(attemptSignal);
          state.modelExpires=this.clock()+3600000;
        }
        const raw=await adapter.generate(state.model,request,attemptSignal);
        if(attemptSignal.aborted)throw new ProviderFailure('Provider timed out',504);
        const text=parseJson(raw,request.schema);
        state.failures=0;state.cooldownUntil=0;
        this.states.set(adapter.name,state);
        console.info('generation provider',adapter.name,state.model,this.clock()-started,'ms');
        return {text,provider:adapter.name,model:state.model};
      }catch(e){
        const failure=e instanceof ProviderFailure?e:new ProviderFailure(attemptSignal.aborted?'Provider timed out':'Provider unavailable',attemptSignal.aborted?504:503);
        state.failures++;
        if(failure.status===404)state.model=undefined;
        const cooldown=failure.status===429?Math.max(30000,failure.retryAfterMs):failure.status===401||failure.status===403?300000:Math.min(120000,10000*2**Math.min(state.failures,3));
        state.cooldownUntil=this.clock()+cooldown;
        this.states.set(adapter.name,state);
        failures.push(`${adapter.name}:${failure.status}`);
        console.warn('generation provider unavailable',adapter.name,failure.status,this.clock()-started,'ms');
      }
    }
    throw new ProviderFailure(signal.aborted?'AI request timed out. Please retry.':`No permitted AI provider is available (${failures.join(', ')||'none configured'}).`,signal.aborted?504:503);
  }
}

async function jsonRequest(url:string,init:RequestInit,signal:AbortSignal){
  try{
    const response=await fetch(url,{...init,signal});
    if(!response.ok){const retry=Number(response.headers.get('retry-after'));throw new ProviderFailure(`Provider returned HTTP ${response.status}`,response.status,Number.isFinite(retry)&&retry>0?retry*1000:0)}
    return await response.json() as Record<string,unknown>;
  }catch(e){if(e instanceof ProviderFailure)throw e;throw new ProviderFailure(signal.aborted?'Provider timed out':'Provider unavailable',signal.aborted?504:503)}
}
const auth=(key:string)=>({Authorization:`Bearer ${key}`,'content-type':'application/json'});
const messages=(request:GenerationRequest)=>[{role:'system',content:request.system},{role:'user',content:request.prompt}];
function choose(ids:string[],preferred:string[]){const model=preferred.find(x=>ids.includes(x));if(!model)throw new ProviderFailure('No approved live model available',404);return model}
function openAiAdapter(name:'groq'|'openrouter'|'nvidia',keyName:string,base:string,preferred:string[]):ProviderAdapter{
  const key=()=>process.env[keyName]||'';
  return {name,configured:()=>Boolean(key())&&(name!=='nvidia'||process.env.NVIDIA_TRIAL_EVAL==='true'),
    discover:async signal=>{
      if(name==='openrouter'){
        const account=await jsonRequest(`${base}/key`,{headers:auth(key())},signal);
        const info=account.data as {is_free_tier?:boolean;limit_remaining?:number}|undefined;
        if(!info?.is_free_tier||info.limit_remaining===0)throw new ProviderFailure('OpenRouter free allowance unavailable',429,60000);
      }
      const catalog=await jsonRequest(`${base}/models`,{headers:auth(key())},signal);
      const models=(catalog.data as {id:string;pricing?:{prompt:string;completion:string}}[]|undefined)||[];
      const ids=models.filter(x=>name!=='openrouter'||x.id.endsWith(':free')&&x.pricing?.prompt==='0'&&x.pricing?.completion==='0').map(x=>x.id);
      return choose(ids,preferred);
    },
    generate:async(model,request,signal)=>{
      const body:Record<string,unknown>={model,messages:messages(request),temperature:0,max_tokens:900,stream:false};
      if(name==='groq')body.response_format={type:'json_schema',json_schema:{name:'rag_response',strict:true,schema:request.schema}};
      if(name==='openrouter')body.provider={data_collection:'deny',allow_fallbacks:false,max_price:{prompt:0,completion:0}};
      const data=await jsonRequest(`${base}/chat/completions`,{method:'POST',headers:auth(key()),body:JSON.stringify(body)},signal);
      return ((data.choices as {message?:{content?:string}}[]|undefined)?.[0]?.message?.content)||'';
    }};
}

export function createGenerationRouter(geminiGenerate:(model:string,body:unknown,signal:AbortSignal)=>Promise<string>){
  const adapters:ProviderAdapter[]=[
    {name:'gemini',configured:()=>Boolean(process.env.GEMINI_API_KEY),discover:async signal=>{
      const catalog=await jsonRequest(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(process.env.GEMINI_API_KEY||'')}`,{},signal);
      const ids=((catalog.models as {name:string;supportedGenerationMethods?:string[]}[]|undefined)||[]).filter(x=>x.supportedGenerationMethods?.includes('generateContent')).map(x=>x.name.replace(/^models\//,''));
      return choose(ids,[process.env.GEMINI_GENERATION_MODEL||'gemini-3.5-flash-lite','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-2.5-flash-lite'].filter(x=>['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-2.5-flash-lite'].includes(x)));
    },generate:async(model,request,signal)=>geminiGenerate(model,request.geminiBody,signal)},
    openAiAdapter('groq','GROQ_API_KEY','https://api.groq.com/openai/v1',['openai/gpt-oss-20b','openai/gpt-oss-120b']),
    openAiAdapter('openrouter','OPENROUTER_API_KEY','https://openrouter.ai/api/v1',['google/gemma-4-26b-a4b-it:free','nvidia/nemotron-3.5-lightning:free','google/gemma-4-31b-it:free']),
    {name:'cloudflare',configured:()=>Boolean(process.env.CLOUDFLARE_API_TOKEN&&process.env.CLOUDFLARE_ACCOUNT_ID),discover:async signal=>{
      const base=`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}`;
      const catalog=await jsonRequest(`${base}/ai/models/search?task=Text%20Generation`,{headers:auth(process.env.CLOUDFLARE_API_TOKEN||'')},signal);
      return choose(((catalog.result as {name:string}[]|undefined)||[]).map(x=>x.name),['@cf/meta/llama-3.3-70b-instruct-fp8-fast','@cf/openai/gpt-oss-20b']);
    },generate:async(model,request,signal)=>{
      const data=await jsonRequest(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${model}`,{method:'POST',headers:auth(process.env.CLOUDFLARE_API_TOKEN||''),body:JSON.stringify({messages:messages(request),max_tokens:900,response_format:{type:'json_schema',json_schema:request.schema}})},signal);
      const response=(data.result as {response?:unknown}|undefined)?.response;
      return typeof response==='string'?response:response?JSON.stringify(response):'';
    }},
    {name:'cohere',configured:()=>Boolean(process.env.COHERE_API_KEY)&&process.env.COHERE_TRIAL_KEY_CONFIRMED==='true',discover:async signal=>{
      const catalog=await jsonRequest('https://api.cohere.com/v1/models?page_size=100',{headers:auth(process.env.COHERE_API_KEY||'')},signal);
      return choose(((catalog.models as {name:string}[]|undefined)||[]).map(x=>x.name),['command-r7b-12-2024','command-r-08-2024']);
    },generate:async(model,request,signal)=>{
      const data=await jsonRequest('https://api.cohere.com/v2/chat',{method:'POST',headers:auth(process.env.COHERE_API_KEY||''),body:JSON.stringify({model,messages:messages(request),response_format:{type:'json_object'},temperature:0})},signal);
      return ((data.message as {content?:{text?:string}[]}|undefined)?.content?.[0]?.text)||'';
    }},
    openAiAdapter('nvidia','NVIDIA_API_KEY','https://integrate.api.nvidia.com/v1',['nvidia/nemotron-3.5-lightning-30b-a3b']),
    {name:'ollama',configured:()=>Boolean(process.env.OLLAMA_BASE_URL),discover:async signal=>{
      const catalog=await jsonRequest(`${process.env.OLLAMA_BASE_URL}/api/tags`,{},signal);
      const ids=((catalog.models as {name:string}[]|undefined)||[]).map(x=>x.name);
      return process.env.OLLAMA_MODEL?choose(ids,[process.env.OLLAMA_MODEL]):ids[0]||Promise.reject(new ProviderFailure('No local Ollama model installed',404));
    },generate:async(model,request,signal)=>{
      const data=await jsonRequest(`${process.env.OLLAMA_BASE_URL}/api/chat`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,messages:messages(request),format:'json',stream:false})},signal);
      return ((data.message as {content?:string}|undefined)?.content)||'';
    }}
  ];
  return new ProviderRouter(adapters);
}
