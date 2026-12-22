'use client';
import {useEffect,useState} from 'react';
function Provider({p,q,service}){
  const [page,setPage]=useState(0);
  const list=p.leads.filter(l=>(!service||l.serviceId==service)&&[l.name,l.phone,l.city,l.description].join(' ').toLowerCase().includes(q.toLowerCase()));
  const pages=Math.max(1,Math.ceil(list.length/5)),n=Math.min(page,pages-1);
  return <section><h2>{p.name}{!p.active&&' (inactive)'}</h2>
    <p>{p.services}. Quota {p.quota}, remaining {p.quota-p.used}, total leads received {p.leads.length}. Subscription {p.subscription}.</p>
    <button onClick={async()=>{const r=await fetch('/api/subscribe',{method:'POST',body:JSON.stringify({providerId:p.id})});const d=await r.json();alert(r.ok?'Payment pending: '+d.paymentId:d.error)}}>Request subscription</button>
    {list.length?<table><thead><tr>{['Customer','Mobile','City','Service','Description','Received'].map(h=><th key={h}>{h}</th>)}</tr></thead>
    <tbody>{list.slice(n*5,n*5+5).map(l=><tr key={l.id}><td>{l.name}</td><td>{l.phone}</td><td>{l.city}</td><td>Service {l.serviceId}</td><td>{l.description}</td><td>{new Date(l.date).toLocaleString()}</td></tr>)}</tbody></table>:<p>No matching leads.</p>}
    <div className="row"><button disabled={!n} onClick={()=>setPage(n-1)}>Previous</button><span>Page {n+1} of {pages}</span><button disabled={n>=pages-1} onClick={()=>setPage(n+1)}>Next</button></div></section>
}
export default function Page(){
  const [data,setData]=useState(null),[q,setQ]=useState(''),[service,setService]=useState(''),[err,setErr]=useState('');
  useEffect(()=>{const load=()=>fetch('/api/dashboard',{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{setData(d);setErr('')}).catch(()=>setErr('Could not refresh. Retrying.'));
    load();const t=setInterval(load,3000);return()=>clearInterval(t)},[]);
  return <><h1>Provider dashboard</h1><div className="row"><input placeholder="Search leads" value={q} onChange={e=>setQ(e.target.value)}/>
    <select value={service} onChange={e=>setService(e.target.value)}><option value="">All services</option>{[1,2,3].map(i=><option key={i} value={i}>Service {i}</option>)}</select></div>
    <p role="status">{err||(!data&&'Loading…')}</p>{data?.map(p=><Provider key={p.id} p={p} q={q} service={service}/>)}</>
}
