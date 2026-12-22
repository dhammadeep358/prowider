'use client';
import {useState} from 'react';
export default function Page(){
  const [key,setKey]=useState(''),[id,setId]=useState(1),[out,setOut]=useState('Results appear here.'),[busy,setBusy]=useState(false);
  const post=async(url,body)=>{const r=await fetch(url,{method:'POST',headers:{'x-test-key':key},body:JSON.stringify(body)});return {http:r.status,...{result:await r.json()}}};
  const run=async fn=>{setBusy(true);try{setOut(JSON.stringify(await fn(),null,2))}catch(e){setOut(String(e))}setBusy(false)};
  const leads=(n,fail)=>async()=>{const check=await post('/api/test',{action:'quotas'});if(check.http!==200)return check;
    return Promise.all(Array.from({length:n},(_,i)=>post('/api/leads',{name:'Test '+(i+1),phone:'9'+String(Math.floor(Math.random()*1e9)).padStart(9,'0'),city:'Pune',serviceId:1+Math.floor(Math.random()*3),description:'Test enquiry',failNotification:fail})))};
  const act=action=>()=>post('/api/test',{action,providerId:Number(id)});
  const buttons=[['Generate 1 lead',leads(1)],['Generate 10 at once',leads(10)],['Generate 20 at once',leads(20)],['Lead with failed email',leads(1,true)],
    ...[['Successful payment','success'],['Failed payment','failed'],['Duplicate webhook','duplicate'],['Invalid signature','invalid'],['View quotas','quotas'],['View pending and history','pending'],
    ['Retry allocations','retryLeads'],['Retry notifications','retryNotifications'],['Toggle provider active','toggle'],['Reset demo data','reset']].map(([l,a])=>[l,act(a)])];
  return <><h1>Test tools</h1><div className="row"><input type="password" placeholder="Test key" value={key} onChange={e=>setKey(e.target.value)}/>
    <select value={id} onChange={e=>setId(e.target.value)}>{[1,2,3,4,5,6,7,8].map(i=><option key={i} value={i}>Provider {i}</option>)}</select></div>
    <div className="row">{buttons.map(([l,f])=><button key={l} disabled={busy} onClick={()=>run(f)}>{l}</button>)}</div><pre>{out}</pre></>
}
