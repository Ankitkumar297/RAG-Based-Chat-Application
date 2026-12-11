import {describe,it,expect,vi} from 'vitest';
import {ProviderRouter,ProviderFailure,type ProviderAdapter,type ProviderName} from './provider-router.js';

const request={system:'Return JSON',prompt:'Question',schema:{type:'object',properties:{answer:{type:'string'}},required:['answer']},geminiBody:{},allowExternal:true};
function adapter(name:ProviderName,generate:ProviderAdapter['generate'],configured=true):ProviderAdapter{
  return {name,configured:()=>configured,discover:async()=>`${name}-live-model`,generate};
}
describe('provider routing',()=>{
  it('falls back on Gemini quota, respects cooldown, and restores Gemini after expiry',async()=>{
    let now=1000;
    const gemini=vi.fn(async()=>{if(now<61000)throw new ProviderFailure('quota',429,60000);return '{"answer":"Gemini restored"}'});
    const groq=vi.fn(async()=>'{"answer":"Groq answer"}');
    const router=new ProviderRouter([adapter('gemini',gemini),adapter('groq',groq)],()=>now);
    expect((await router.route(request)).provider).toBe('groq');
    now=2000;
    expect((await router.route(request)).provider).toBe('groq');
    expect(gemini).toHaveBeenCalledTimes(1);
    now=61001;
    expect((await router.route(request)).provider).toBe('gemini');
  });
  it('skips missing keys, invalid keys, unavailable models, and malformed JSON in order',async()=>{
    const names:ProviderName[]=['gemini','groq','openrouter','cloudflare','cohere'];
    const calls:string[]=[];
    const adapters=names.map((name,i)=>({name,configured:()=>i!==0,discover:async()=>{calls.push(`${name}:discover`);if(name==='openrouter')throw new ProviderFailure('model unavailable',404);return `${name}-model`},generate:async()=>{calls.push(`${name}:generate`);if(name==='groq')throw new ProviderFailure('invalid key',401);if(name==='cloudflare')return 'not JSON';return '{"answer":"Cohere answer"}'}}));
    const result=await new ProviderRouter(adapters).route(request);
    expect(result.provider).toBe('cohere');
    expect(calls).toEqual(['groq:discover','groq:generate','openrouter:discover','cloudflare:discover','cloudflare:generate','cohere:discover','cohere:generate']);
  });
  it('does not send private passages to external or trial-only providers without permission',async()=>{
    const groq=vi.fn(async()=>'{"answer":"external"}');
    const nvidia=vi.fn(async()=>'{"answer":"trial"}');
    const router=new ProviderRouter([adapter('gemini',async()=>'{"answer":"primary"}'),adapter('groq',groq),adapter('nvidia',nvidia)]);
    expect((await router.route({...request,allowExternal:false})).provider).toBe('gemini');
    expect(groq).not.toHaveBeenCalled();
    const second=new ProviderRouter([adapter('nvidia',nvidia)]);
    await expect(second.route(request)).rejects.toMatchObject({status:503});
    expect(nvidia).not.toHaveBeenCalled();
  });
  it('returns a bounded error when all permitted providers are unavailable',async()=>{
    const router=new ProviderRouter([adapter('gemini',async()=>{throw new ProviderFailure('quota',429,60000)}),adapter('groq',async()=>{throw new ProviderFailure('down',503)})]);
    await expect(router.route(request)).rejects.toMatchObject({status:503});
  });
});
