import {describe,it,expect} from 'vitest';import {answerSchema} from './ai.js';
describe('answer shape',()=>{it('rejects fabricated citation IDs',()=>{expect(()=>answerSchema.parse({answer:'x',citations:['invented'],kind:'fact'})).toThrow()});it('accepts explicit uncertainty',()=>{expect(answerSchema.parse({answer:'Unknown',citations:[],kind:'insufficient'}).kind).toBe('insufficient')})});
