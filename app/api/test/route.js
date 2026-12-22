import crypto from 'crypto';
import {pool,tx,lock,authorized} from '@/lib/db';
import {sign,handleWebhook} from '@/lib/payments';
import {retryAllocations,sendNotifications} from '@/lib/leads';
export async function POST(req){
  if(!authorized(req))return Response.json({error:'Wrong test key'},{status:401});
  const {action,providerId=1}=await req.json(), q=async s=>(await pool.query(s)).rows;
  if(['success','failed','duplicate','invalid'].includes(action)){
    const {rows:[p]}=await pool.query('INSERT INTO payments(provider_id) VALUES($1) RETURNING id',[providerId]);
    const raw=JSON.stringify({eventId:crypto.randomUUID(),paymentId:p.id,type:action==='failed'?'payment.failed':'payment.success'});
    const signature=action==='invalid'?'bad-signature':sign(raw);
    const calls=action==='duplicate'?3:1, results=await Promise.all(Array.from({length:calls},()=>handleWebhook(raw,signature)));
    return Response.json(results.map(([status,body])=>({status,...body})));
  }
  if(action==='quotas')return Response.json(await q('SELECT id,name,used,quota,quota-used AS remaining,active,subscription FROM providers ORDER BY id'));
  if(action==='pending')return Response.json({leads:await q("SELECT id,service_id,reason FROM leads WHERE status='pending' ORDER BY id"),
    failedNotifications:await q("SELECT lead_id,provider_id,attempts,error FROM notifications WHERE status<>'sent'"),
    paymentEvents:await q('SELECT * FROM payment_events ORDER BY created_at DESC LIMIT 10')});
  if(action==='retryLeads')return Response.json(await retryAllocations());
  if(action==='retryNotifications')return Response.json(await sendNotifications(true));
  if(action==='toggle'){await pool.query('UPDATE providers SET active=NOT active WHERE id=$1',[providerId]);
    return Response.json(await q('SELECT id,name,active FROM providers ORDER BY id'))}
  if(action==='reset'){await tx(async c=>{await lock(c);await c.query('TRUNCATE leads,assignments,notifications,payments,payment_events');
    await c.query("UPDATE providers SET used=0,active=true,last_assigned=0,subscription='inactive'")});return Response.json({ok:true})}
  return Response.json({error:'Unknown action'},{status:400});
}
