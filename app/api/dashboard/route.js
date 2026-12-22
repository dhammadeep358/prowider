import {pool,month} from '@/lib/db';
export const dynamic='force-dynamic';
export async function GET(){
  const {rows}=await pool.query(`SELECT p.id,p.name,p.active,p.quota,p.subscription,
    CASE WHEN p.period=${month} THEN p.used ELSE 0 END AS used,
    (SELECT string_agg(s.name,', ' ORDER BY s.id) FROM service_rules r JOIN services s ON s.id=r.service_id WHERE r.provider_id=p.id) AS services,
    COALESCE((SELECT json_agg(json_build_object('id',l.id,'name',l.name,'phone',l.phone,'city',l.city,'serviceId',l.service_id,'description',l.description,'date',a.created_at) ORDER BY a.created_at DESC)
      FROM assignments a JOIN leads l ON l.id=a.lead_id WHERE a.provider_id=p.id),'[]') AS leads
    FROM providers p ORDER BY p.id`);
  return Response.json(rows);
}
