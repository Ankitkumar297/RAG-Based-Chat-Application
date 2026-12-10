import pg from 'pg';
import { readFile } from 'node:fs/promises';
export const pool = new pg.Pool({connectionString:process.env.DATABASE_URL,max:10});
export async function migrate(){await pool.query(await readFile(new URL('../sql/001_init.sql',import.meta.url),'utf8'));}
