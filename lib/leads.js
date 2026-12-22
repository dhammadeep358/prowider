import {pool,tx,lock,month} from './db';
// Caller must hold lock(). Assigns exactly 3 providers, or none.
async function allocate(c,lead,simulateFail){
  await c.query(`UPDATE providers SET used=0, period=${month} WHERE period<>${month}`);
  const {rows}=await c.query(`SELECT p.*,r.mandatory FROM service_rules r JOIN providers p ON p.id=r.provider_id
    WHERE r.service_id=$1 ORDER BY r.mandatory DESC,p.last_assigned,p.id`,[lead.service_id]);
  const ok=p=>p.active&&p.used<p.quota;
  const must=rows.filter(p=>p.mandatory), rest=rows.filter(p=>!p.mandatory&&ok(p)).slice(0,3-must.length);
  const bad=must.filter(p=>!ok(p));
  const reason=bad.length?bad.map(p=>`${p.name}: ${p.active?'quota exhausted':'inactive'}`).join('; ')
    :must.length+rest.length<3?'Not enough eligible providers':null;
  if(reason){await c.query('UPDATE leads SET reason=$2 WHERE id=$1',[lead.id,reason]);return {status:'pending',reason}}
  for(const p of [...must,...rest]){
    await c.query('INSERT INTO assignments(lead_id,provider_id) VALUES($1,$2)',[lead.id,p.id]);
    await c.query("UPDATE providers SET used=used+1,last_assigned=nextval('rotation_seq') WHERE id=$1",[p.id]);
    await c.query('INSERT INTO notifications(lead_id,provider_id,simulate_fail) VALUES($1,$2,$3)',[lead.id,p.id,simulateFail]);
  }
  await c.query("UPDATE leads SET status='assigned',reason=NULL WHERE id=$1",[lead.id]);
  return {status:'assigned',providers:[...must,...rest].map(p=>p.name)};
}
export async function createLead(d,simulateFail=false){
  const result=await tx(async c=>{await lock(c);
    const {rows:[lead]}=await c.query('INSERT INTO leads(name,phone,city,service_id,description) VALUES($1,$2,$3,$4,$5) RETURNING *',
      [d.name,d.phone,d.city,d.serviceId,d.description]);
    return {id:lead.id,...await allocate(c,lead,simulateFail)}});
  await sendNotifications().catch(console.error); // after commit: a failure never loses the lead
  return result;
}
export async function retryAllocations(){
  const {rows}=await pool.query("SELECT id FROM leads WHERE status='pending' ORDER BY id");
  let assigned=0;
  for(const {id} of rows) await tx(async c=>{await lock(c);
    const {rows:[l]}=await c.query("SELECT * FROM leads WHERE id=$1 AND status='pending'",[id]);
    if(l&&(await allocate(c,l,false)).status==='assigned')assigned++});
  await sendNotifications();
  return {checked:rows.length,assigned};
}
// Email is simulated. Replace the throw/no-op below with a real provider (use a timeout).
export async function sendNotifications(retry=false){
  return tx(async c=>{
    const {rows}=await c.query('SELECT * FROM notifications WHERE status=ANY($1) ORDER BY id LIMIT 100 FOR UPDATE SKIP LOCKED',
      [retry?['pending','failed']:['pending']]);
    let sent=0,failed=0;
    for(const n of rows){
      const fail=n.simulate_fail&&!retry; fail?failed++:sent++;
      await c.query('UPDATE notifications SET status=$2,error=$3,attempts=attempts+1 WHERE id=$1',
        [n.id,fail?'failed':'sent',fail?'Simulated email failure':null]);
    }
    return {sent,failed};
  });
}
