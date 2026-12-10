import {describe,it,expect} from 'vitest';
import {lexicalQuery} from './retrieval.js';

describe('lexical query',()=>{it('retains exact numeric and table terms without user-supplied syntax',()=>{expect(lexicalQuery('According to the UNICEF report, what was total expenditure in 2024 (US$ millions)?')).toBe('unicef | total | expenditure | 2024')});it('deduplicates terms',()=>{expect(lexicalQuery('North north Q4 2025')).toBe('north | 2025')})});
