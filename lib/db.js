import {Pool} from 'pg';
export const pool=globalThis.pool||=new Pool({connectionString:process.env.DATABASE_URL,max:5});
export async function tx(fn){const c=await pool.connect();try{await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r}
catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}}
// One transaction-wide lock: all quota and rotation changes happen one at a time.
export const lock=c=>c.query('SELECT pg_advisory_xact_lock(1)');
export const month="to_char(now() at time zone 'Asia/Kolkata','YYYY-MM')";
export const authorized=req=>!!process.env.TEST_KEY&&req.headers.get('x-test-key')===process.env.TEST_KEY;
