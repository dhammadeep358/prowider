import crypto from 'crypto';
import {tx,lock,month} from './db';
export const sign=body=>{if(!process.env.WEBHOOK_SECRET)throw new Error('WEBHOOK_SECRET missing');
  return crypto.createHmac('sha256',process.env.WEBHOOK_SECRET).update(body).digest('hex')};
export async function handleWebhook(raw,signature){
  const a=Buffer.from(sign(raw)),b=Buffer.from(signature||'');
  if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return [401,{error:'Invalid signature'}];
  let e;try{e=JSON.parse(raw)}catch{return [400,{error:'Invalid JSON'}]}
  if(!e?.eventId||!/^[0-9a-f-]{36}$/i.test(e.paymentId)||!['payment.success','payment.failed'].includes(e.type))return [400,{error:'Invalid event'}];
  return tx(async c=>{await lock(c);
    const {rows:[p]}=await c.query('SELECT * FROM payments WHERE id=$1 FOR UPDATE',[e.paymentId]);
    if(!p)return [404,{error:'Unknown payment'}];
    const outcome=p.status!=='pending'?'ignored':e.type==='payment.success'?'activated':'failed';
    const ins=await c.query('INSERT INTO payment_events(event_id,payment_id,type,outcome) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[e.eventId,p.id,e.type,outcome]);
    if(!ins.rowCount)return [200,{outcome:'duplicate, nothing changed'}];
    if(outcome!=='ignored')await c.query('UPDATE payments SET status=$2 WHERE id=$1',[p.id,outcome==='activated'?'paid':'failed']);
    if(outcome==='activated')await c.query(`UPDATE providers SET subscription='active',used=0,period=${month} WHERE id=$1`,[p.provider_id]);
    return [200,{outcome}];
  });
}
