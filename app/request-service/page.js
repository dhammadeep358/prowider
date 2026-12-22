'use client';
import {useState} from 'react';
export default function Page(){
  const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();const form=e.target;setBusy(true);setMsg('');
    try{const r=await fetch('/api/leads',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      const d=await r.json();setMsg(r.ok?(d.status==='assigned'?'Enquiry sent to three providers.':'Enquiry saved. A provider will be assigned later.'):d.error);if(r.ok)form.reset();
    }catch{setMsg('Network error. Try again.')}setBusy(false)}
  return <><h1>Request a service</h1><form onSubmit={submit}>
    <input name="name" placeholder="Your name" required maxLength={100}/>
    <input name="phone" placeholder="10-digit mobile number" inputMode="tel" required/>
    <input name="city" placeholder="City" required maxLength={100}/>
    <select name="serviceId" required defaultValue=""><option value="" disabled>Choose a service</option>{[1,2,3].map(i=><option key={i} value={i}>Service {i}</option>)}</select>
    <textarea name="description" placeholder="Describe what you need" rows={4} required maxLength={2000}/>
    <button disabled={busy}>{busy?'Sending…':'Send enquiry'}</button><p role="status">{msg}</p></form></>
}
