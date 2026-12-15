'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Bell, BellRing, Volume2, X } from 'lucide-react';
import { announcedReceipt, readReminderReceipts, reminderKey, shouldAnnounceReminder, type FollowUpReminder, type ReminderReceipt } from '@/lib/follow-up-reminders';
import styles from './FollowUpAlerts.module.css';

export default function FollowUpAlerts() {
  const { data: session, status } = useSession(), pathname = usePathname();
  const userId = session?.user?.id || '';
  const [ready,setReady]=useState(false),[alerts,setAlerts]=useState<FollowUpReminder[]>([]),[error,setError]=useState(''),[dueCount,setDueCount]=useState(0);
  const audio=useRef<AudioContext|null>(null),soundTimer=useRef<ReturnType<typeof setTimeout>|null>(null),polling=useRef(false);
  const tones=useRef<OscillatorNode[]>([]);
  const storageKey=`spm-follow-up-receipts-v1:${userId}`;
  const stopSound=useCallback(()=>{if(soundTimer.current)clearTimeout(soundTimer.current);soundTimer.current=null;for(const tone of tones.current)try{tone.stop();tone.disconnect();}catch{/* Already stopped. */}tones.current=[];void audio.current?.suspend().catch(()=>undefined);},[]);
  const ring=useCallback(()=>{
    const context=audio.current;if(!context||context.state!=='running')return;
    const start=context.currentTime;
    for(let n=0;n<12;n++)for(const [offset,frequency] of [[0,740],[0.22,980]]){
      const oscillator=context.createOscillator(),gain=context.createGain(),at=start+n*1.3+offset;
      oscillator.frequency.value=frequency;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(0.13,at+0.025);gain.gain.exponentialRampToValueAtTime(0.001,at+0.18);
      oscillator.connect(gain);gain.connect(context.destination);oscillator.start(at);oscillator.stop(at+0.2);tones.current.push(oscillator);
    }
    if(soundTimer.current)clearTimeout(soundTimer.current);soundTimer.current=setTimeout(stopSound,16_000);
  },[stopSound]);
  const receipts=useCallback(()=>{try{return readReminderReceipts(localStorage.getItem(storageKey));}catch{return {};}},[storageKey]);
  const save=useCallback((value:Record<string,ReminderReceipt>)=>{try{localStorage.setItem(storageKey,JSON.stringify(value));return true;}catch{setError('Browser storage is blocked. Alarm deduplication needs storage; use the follow-up queue.');return false;}},[storageKey]);
  const close=useCallback((lead:FollowUpReminder,snooze=false)=>{
    const next=receipts();next[reminderKey(lead)]={attempts:snooze?0:2,nextAt:snooze?Date.now()+15*60_000:Number.MAX_SAFE_INTEGER,expiresAt:Date.now()+2*86_400_000};save(next);
    setAlerts(items=>items.filter(item=>reminderKey(item)!==reminderKey(lead)));stopSound();
  },[receipts,save,stopSound]);
  useEffect(()=>{setReady(false);setAlerts([]);setDueCount(0);stopSound();return stopSound;},[userId,stopSound]);
  useEffect(()=>()=>{void audio.current?.close();},[]);
  useEffect(()=>{
    if(status!=='authenticated'||!userId||pathname.startsWith('/admin/login'))return;
    let active=true;const controller=new AbortController();
    const load=async()=>{
      if(polling.current)return;polling.current=true;
      try{
        const response=await fetch('/api/crm/follow-ups?mode=alarms',{cache:'no-store',signal:controller.signal});
        if(response.status===401||response.status===403){if(active){setAlerts([]);setReady(false);setDueCount(0);stopSound();}return;}
        if(!response.ok)throw new Error('Follow-up check failed. Open the queue or retry when online.');
        const data=await response.json();if(!active||data.userId!==userId||!Array.isArray(data.reminders))return;
        const due=data.reminders as FollowUpReminder[];setDueCount(due.length);setError('');
        const keys=new Set(due.map(reminderKey));setAlerts(current=>current.filter(item=>keys.has(reminderKey(item))));
        if(!ready)return;
        const present=()=>{
          if(!active)return;const previous=receipts(),fresh=due.filter(item=>shouldAnnounceReminder(item,previous[reminderKey(item)]));if(!fresh.length)return;
          for(const item of fresh)previous[reminderKey(item)]=announcedReceipt(previous[reminderKey(item)]);
          if(!save(previous))return;
          setAlerts(current=>[...current.filter(item=>!fresh.some(next=>reminderKey(next)===reminderKey(item))),...fresh].slice(0,10));
          void audio.current?.resume().then(ring).catch(()=>setError('Sound is blocked. Click Test sound to re-enable it.'));
          if('Notification' in window&&Notification.permission==='granted')try{
            const note=new Notification('Spectra Pack: follow-up due',{body:`${fresh.length} assigned follow-up${fresh.length===1?' is':'s are'} due. Open your CRM queue.`,tag:`spm-follow-up:${userId}`,icon:'/favicon.png'});
            note.onclick=()=>{window.focus();window.location.assign('/admin/follow-ups');note.close();};
          }catch{/* The in-app alert remains available. */}
        };
        if(navigator.locks)await navigator.locks.request(`spm-follow-up:${userId}`,{ifAvailable:true},lock=>{if(lock)present();});else present();
      }catch(e){if(active&&!controller.signal.aborted)setError(e instanceof Error?e.message:'Follow-up check failed.');}
      finally{polling.current=false;}
    };
    void load();const timer=setInterval(()=>void load(),30_000);const wake=()=>void load();window.addEventListener('online',wake);window.addEventListener('focus',wake);
    return()=>{active=false;controller.abort();clearInterval(timer);window.removeEventListener('online',wake);window.removeEventListener('focus',wake);};
  },[status,userId,pathname,ready,receipts,save,ring,stopSound]);
  async function enable(){
    try{
      if(!audio.current)audio.current=new AudioContext();await audio.current.resume();
      if('Notification' in window&&Notification.permission==='default')await Notification.requestPermission();
      setReady(true);setError('');ring();
    }catch{setError('Sound could not start. Keep the follow-up queue open and check browser sound settings.');}
  }
  if(status!=='authenticated'||!userId||pathname.startsWith('/admin/login'))return null;
  return <>
    <div className={styles.dock} aria-label="Follow-up reminders">
      <Link href="/admin/follow-ups"><Bell size={17}/>Follow-ups{dueCount>0?` (${dueCount})`:''}</Link>
      <button type="button" onClick={()=>void enable()}><Volume2 size={16}/>{ready?'Test sound':'Enable alarms'}</button>
      {ready&&<button type="button" aria-label="Pause browser alarms" onClick={()=>{setReady(false);setAlerts([]);stopSound();}}>Pause</button>}
      {error&&<p role="status">{error}</p>}
    </div>
    {alerts.length>0&&<section className={styles.panel} role="region" aria-live="polite" aria-label="Assigned follow-ups due">
      <header><BellRing size={21}/><strong>Follow-up lena hai</strong><button type="button" onClick={stopSound}>Mute sound</button></header>
      <p className={styles.hint}>Scheduled time in IST. Unanswered alerts repeat once after 15 minutes; the lead stays in your overdue queue.</p>
      <div className={styles.list}>{alerts.map(lead=><article key={reminderKey(lead)}>
        <strong>{lead.name}</strong><span>{lead.company||lead.machineInterest}</span><time>{new Date(lead.dueAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})} IST</time>
        <div><Link href={`/admin/follow-ups?lead=${encodeURIComponent(lead.id)}`} onClick={stopSound}>Open follow-up</Link><button type="button" onClick={()=>close(lead,true)}>Snooze 15 min</button><button type="button" onClick={()=>close(lead)} aria-label={`Dismiss alert for ${lead.name}`}><X size={15}/>Dismiss</button></div>
      </article>)}</div>
    </section>}
  </>;
}
