import {describe,it,expect,vi} from 'vitest';
import {answerQuestion} from './answer.js';
import {AIProviderError} from './ai.js';
import type {Source} from './retrieval.js';

const source:Source={id:'chunk-1',version_id:'version-1',document_id:'document-1',name:'policy.pdf',version:1,page:1,content:'Annual leave is 18 days.',score:1};
function deferred<T>(){let resolve!:(value:T)=>void;const promise=new Promise<T>(r=>{resolve=r});return {promise,resolve}}

describe('answer race boundary',()=>{
  it('uses a separate local vector space when Gemini query embedding is exhausted',async()=>{
    const ensureLocal=vi.fn(async()=>{});
    const retrieve=vi.fn(async()=>[source]);
    const client={query:vi.fn(async(sql:string)=>sql.includes('FOR SHARE')?{rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]}:{rows:[{id:'message-1'}]}),release:vi.fn()};
    const pool={query:async()=>({rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]}),connect:async()=>client};
    const response=await answerQuestion({pool:pool as any,embed:async()=>{throw new AIProviderError('quota',429)},embedLocal:async()=>Array(384).fill(1),ensureLocal,hasCompleteGemini:async()=>true,retrieve,generate:async()=>({answer:'18 days',citations:[0],kind:'fact',provider:'groq'}),verify:async()=>true},'user-1','chat-1','How much leave?',['document-1']);
    expect(response).toMatchObject({status:200,data:{provider:'groq',embeddingModel:'Xenova/all-MiniLM-L6-v2@q8'}});
    expect(ensureLocal).toHaveBeenCalledWith('user-1',['document-1'],undefined);
    expect(retrieve).toHaveBeenCalledWith('user-1',['document-1'],'How much leave?',Array(384).fill(1),'local');
  });
  it('does not persist an answer after its request deadline',async()=>{
    const controller=new AbortController();
    const client={query:vi.fn(async()=>{throw Error('timed-out answer was persisted')}),release:vi.fn()};
    const pool={query:async()=>({rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]}),connect:vi.fn(async()=>client)};
    await expect(answerQuestion({pool:pool as any,embed:async()=>{controller.abort();return [1]},retrieve:async()=>[source],generate:async()=>({answer:'18 days',citations:[0],kind:'fact'}),verify:async()=>true},'user-1','chat-1','How much leave?',['document-1'],controller.signal)).rejects.toThrow('timed out');
    expect(pool.connect).not.toHaveBeenCalled();
  });
  for(const change of ['replacement','deletion'] as const){
    it(`returns 409 without saving when ${change} completes during generation`,async()=>{
      const gate=deferred<void>();const entered=deferred<void>();
      let active:string|null='version-1';
      const client={query:vi.fn(async(sql:string)=>{
        if(sql.includes('FOR SHARE'))return {rowCount:active?1:0,rows:active?[{id:'document-1',active_version_id:active}]:[]};
        if(sql.includes('INSERT INTO'))throw Error('stale answer was persisted');
        return {rowCount:0,rows:[]};
      }),release:vi.fn()};
      const pool={query:vi.fn(async()=>({rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]})),connect:vi.fn(async()=>client)};
      const pending=answerQuestion({pool:pool as any,embed:async()=>[1],retrieve:async()=>[source],generate:async()=>{entered.resolve();await gate.promise;return {answer:'18 days',citations:[0],kind:'fact'}},verify:async()=>true},'user-1','chat-1','How much leave?',['document-1']);
      await entered.promise;
      active=change==='replacement'?'version-2':null;
      gate.resolve();
      const response=await pending;
      expect(response).toMatchObject({status:409});
      expect(client.query.mock.calls.some(([sql])=>String(sql).includes('INSERT INTO'))).toBe(false);
      expect(client.query.mock.calls.map(([sql])=>sql)).toContain('ROLLBACK');
    });
  }
  it('rejects a change to a selected document even when retrieval cited only another document',async()=>{
    const gate=deferred<void>();const entered=deferred<void>();
    const client={query:vi.fn(async(sql:string)=>{
      if(sql.includes('FOR SHARE'))return {rowCount:2,rows:[{id:'document-1',active_version_id:'version-1'},{id:'document-2',active_version_id:'version-3'}]};
      if(sql.includes('INSERT INTO'))throw Error('stale answer was persisted');
      return {rows:[]};
    }),release:vi.fn()};
    const pool={query:async()=>({rowCount:2,rows:[{id:'document-1',active_version_id:'version-1'},{id:'document-2',active_version_id:'version-2'}]}),connect:async()=>client};
    const pending=answerQuestion({pool:pool as any,embed:async()=>[1],retrieve:async()=>[source],generate:async()=>{entered.resolve();await gate.promise;return {answer:'18 days',citations:[0],kind:'fact'}},verify:async()=>true},'user-1','chat-1','Compare leave',['document-1','document-2']);
    await entered.promise;gate.resolve();
    expect(await pending).toMatchObject({status:409});
    expect(client.query.mock.calls.some(([sql])=>String(sql).includes('INSERT INTO'))).toBe(false);
  });
  it('replaces an unsupported factual answer with insufficiency before persistence',async()=>{
    const inserted:string[]=[];
    const client={query:vi.fn(async(sql:string,args?:unknown[])=>{
      if(sql.includes('FOR SHARE'))return {rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]};
      if(sql.includes('INSERT INTO messages')){inserted.push(String(args?.[2]));return {rows:[{id:'message-1'}]}}
      return {rows:[]};
    }),release:vi.fn()};
    const pool={query:async()=>({rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]}),connect:async()=>client};
    const result=await answerQuestion({pool:pool as any,embed:async()=>[1],retrieve:async()=>[source],generate:async()=>({answer:'Annual leave is 99 days.',citations:[0],kind:'fact'}),verify:async()=>false},'user-1','chat-1','How much leave?',['document-1']);
    expect(result).toMatchObject({status:200,data:{kind:'insufficient',citations:[]}});
    expect(inserted).not.toContain('Annual leave is 99 days.');
  });
  it('rejects a fabricated citation index before calling the verifier',async()=>{
    const verify=vi.fn();
    const client={query:vi.fn(async(sql:string)=>sql.includes('FOR SHARE')?{rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]}:{rows:[{id:'message-1'}]}),release:vi.fn()};
    const pool={query:async()=>({rowCount:1,rows:[{id:'document-1',active_version_id:'version-1'}]}),connect:async()=>client};
    const result=await answerQuestion({pool:pool as any,embed:async()=>[1],retrieve:async()=>[source],generate:async()=>({answer:'Invented fact',citations:[9],kind:'fact'}),verify},'user-1','chat-1','Question?',['document-1']);
    expect(result).toMatchObject({status:200,data:{kind:'insufficient',citations:[]}});
    expect(verify).not.toHaveBeenCalled();
  });
});

