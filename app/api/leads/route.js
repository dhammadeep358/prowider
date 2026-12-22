import {createLead} from '@/lib/leads';
import {authorized} from '@/lib/db';
export async function POST(req){
  const b=await req.json().catch(()=>null)||{}, s=v=>String(v??'').trim();
  const d={name:s(b.name),phone:s(b.phone).replace(/[\s-]/g,'').replace(/^\+91/,''),city:s(b.city),serviceId:Number(b.serviceId),description:s(b.description)};
  if(!d.name||d.name.length>100||!d.city||d.city.length>100||!d.description||d.description.length>2000||!/^[6-9]\d{9}$/.test(d.phone)||![1,2,3].includes(d.serviceId))
    return Response.json({error:'Fill every field. Mobile must be 10 digits starting with 6-9.'},{status:400});
  try{return Response.json(await createLead(d,authorized(req)&&b.failNotification===true),{status:201})}
  catch(e){if(e.code==='23505')return Response.json({error:'This mobile number already has an enquiry for this service.'},{status:409});
    console.error(e);return Response.json({error:'Could not save. Try again.'},{status:500})}
}
