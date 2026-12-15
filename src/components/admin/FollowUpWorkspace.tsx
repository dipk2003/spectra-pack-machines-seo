'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { istDateTimeInput, parseIstDateTime } from '@/lib/follow-up-reminders';
import type { CrmLead } from '@/lib/crm-types';
import styles from './FollowUpWorkspace.module.css';
type Row={id:string;name:string;company:string;machineInterest:string;dueAt:string|null};
type Queue={overdue:Row[];upcoming:Row[];missing:Row[]};
export default function FollowUpWorkspace({canManageTeam}:{canManageTeam:boolean}){
  const [queue,setQueue]=useState<Queue|null>(null),[tab,setTab]=useState<keyof Queue>('overdue'),[lead,setLead]=useState<CrmLead|null>(null),[date,setDate]=useState(''),[note,setNote]=useState(''),[result,setResult]=useState('attempted'),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState('');
  const refresh=useCallback(async(signal?:AbortSignal)=>{
    try{const r=await fetch('/api/crm/follow-ups',{cache:'no-store',signal});const data=await r.json();if(!r.ok)throw new Error(data.error||'Queue unavailable.');setQueue(data);setError('');}
    catch(e){if(!signal?.aborted)setError(e instanceof Error?e.message:'Queue unavailable.');}
  },[]);
  useEffect(()=>{const c=new AbortController();void refresh(c.signal);const timer=setInterval(()=>{if(document.visibilityState==='visible')void refresh(c.signal);},60_000);setSelected(new URLSearchParams(location.search).get('lead')||'');return()=>{c.abort();clearInterval(timer);};},[refresh]);
  useEffect(()=>{
    if(!selected){setLead(null);return;}const c=new AbortController();setLead(null);setMessage('');
    void fetch(`/api/crm/leads/${encodeURIComponent(selected)}`,{cache:'no-store',signal:c.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'Lead unavailable.');if(!c.signal.aborted){setLead(d.lead);setDate(istDateTimeInput(d.lead.nextFollowUpAt||new Date(Date.now()+86_400_000).toISOString()));setNote('');}}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();
  },[selected]);
  async function reschedule(clear=false){
    if(!lead||busy)return;setBusy(true);setMessage('');setError('');
    try{const when=clear?null:parseIstDateTime(date);if(when&&Date.parse(when)<=Date.now())throw new Error('Choose a future follow-up time in IST.');const r=await fetch(`/api/crm/leads/${lead.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({nextFollowUpAt:when})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not save follow-up.');setLead(d.lead);setMessage(clear?'Next follow-up cleared. Existing sales history is retained.':'Next follow-up saved in IST. Old scheduled alerts will stop on the next check.');await refresh();}
    catch(e){setError(e instanceof Error?e.message:'Save failed.');}finally{setBusy(false);}
  }
  async function logOutcome(){
    if(!lead||busy)return;setBusy(true);setError('');setMessage('');
    try{if(!note.trim())throw new Error('Add the conversation or attempt result.');const r=await fetch(`/api/crm/leads/${lead.id}/activities`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({activityType:'call',contactStatus:result,body:note.trim(),outcome:result==='completed'?'Conversation completed':'Call attempted'})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not record outcome.');setNote('');setMessage('Call outcome saved in lead history. Set the next follow-up separately below.');}
    catch(e){setError(e instanceof Error?e.message:'Save failed.');}finally{setBusy(false);}
  }
  const choose=(id:string)=>{setSelected(id);history.replaceState(null,'',`/admin/follow-ups?lead=${encodeURIComponent(id)}`);};
  return <main className={styles.workspace}>
    <header><span>SALES WORK QUEUE</span><h1>Every follow-up, at the right time.</h1><p>Your assigned leads. Dates and times are in IST. Enable alarms below to allow sound and optional browser notifications.</p><p>Keep CRM open and online for browser alarms. Installed phone/Windows apps use their own notification settings; device sleep or network delays can delay delivery.</p></header>
    <div className={styles.links}><Link href="/admin/leads?view=due-today">Today&apos;s CRM leads</Link><Link href="/admin/leads?view=no-follow-up">Missing next step</Link>{canManageTeam&&<><Link href="/admin/operations">Team action centre</Link><Link href="/admin/machine-drawings">Machine PDF drawings</Link></>}</div>
    {error&&<p className={styles.error} role="alert">{error}</p>}{message&&<p className={styles.success} role="status">{message}</p>}
    <div className={styles.columns}><section>
      <div className={styles.tabs}>{(['overdue','upcoming','missing'] as const).map(key=><button type="button" aria-pressed={tab===key} key={key} onClick={()=>setTab(key)}>{key==='missing'?'No date':key==='upcoming'?'Next 7 days':'Overdue'} ({queue?.[key].length||0})</button>)}<button type="button" onClick={()=>void refresh()}>Refresh</button></div>
      {!queue?<p>Loading your follow-ups...</p>:queue[tab].length===0?<p className={styles.empty}>No leads in this queue.</p>:<div className={styles.rows}>{queue[tab].map(row=><button type="button" disabled={busy} key={row.id} aria-pressed={selected===row.id} onClick={()=>choose(row.id)}><strong>{row.name}</strong><span>{row.company||row.machineInterest||'Machine enquiry'}</span><time>{row.dueAt?`${new Date(row.dueAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})} IST`:'No next follow-up date'}</time></button>)}</div>}
      <small>Up to 100 overdue, 100 upcoming and 50 unscheduled leads shown. Full history remains in Sales CRM.</small>
    </section><section className={styles.detail} aria-label="Follow-up details">
      {!lead?<p>{selected?'Loading selected lead...':'Select a lead to record the result or schedule the next follow-up.'}</p>:<>
        <h2>{lead.name}</h2><p>{lead.company} {lead.machineInterest}</p><p><strong>Stage:</strong> {lead.status}</p><div className={styles.links}>{lead.phone&&<a href={`tel:${lead.phone.replace(/[^+\d]/g,'')}`}>Call customer</a>}<Link href={`/admin/leads?q=${encodeURIComponent(lead.name)}`}>Full lead workspace</Link></div>
        <h3>Call outcome</h3><label>Result<select value={result} onChange={e=>setResult(e.target.value)}><option value="attempted">Attempted / no conversation</option><option value="completed">Conversation completed</option></select></label><label>Work note<textarea value={note} maxLength={4000} onChange={e=>setNote(e.target.value)} placeholder="Requirement confirmed, quotation discussed, no answer..."/></label><button disabled={busy||!note.trim()} onClick={()=>void logOutcome()}>Save call outcome</button>
        <h3>Next follow-up</h3><label>Date and time (IST)<input type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/></label><div className={styles.links}><button disabled={busy} onClick={()=>void reschedule()}>Save next follow-up</button><button disabled={busy||!lead.nextFollowUpAt} onClick={()=>void reschedule(true)}>Clear next date</button></div>
      </>}
    </section></div>
  </main>;
}
