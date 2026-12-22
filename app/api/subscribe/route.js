import {pool} from '@/lib/db';
export async function POST(req){
  const id=Number((await req.json().catch(()=>null))?.providerId);
  if(!Number.isInteger(id)||id<1||id>8)return Response.json({error:'providerId must be 1-8'},{status:400});
  const {rows:[p]}=await pool.query('INSERT INTO payments(provider_id) VALUES($1) RETURNING id,status',[id]);
  return Response.json({paymentId:p.id,status:p.status},{status:201});
}
