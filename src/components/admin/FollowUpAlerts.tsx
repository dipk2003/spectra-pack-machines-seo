'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Bell, BellRing, Clock, RefreshCw, Volume2, VolumeX, X } from 'lucide-react';
import { followUpPriority } from '@/lib/follow-up-reminders';
import { useFollowUpInbox } from './useFollowUpInbox';
import styles from './FollowUpAlerts.module.css';

export default function FollowUpAlerts() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const active = status === 'authenticated' && !pathname.startsWith('/admin/login');
  return active && session?.user?.id ? <FollowUpInbox key={session.user.id} userId={session.user.id} /> : null;
}

function FollowUpInbox({ userId }: { userId: string }) {
  const inbox = useFollowUpInbox(userId);
  const dialog = useRef<HTMLDialogElement>(null);
  const [limit, setLimit] = useState(20);
  const today = inbox.leads.filter(lead => followUpPriority(lead.dueAt, inbox.asOf) === 'today').length;
  useEffect(() => {
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    if (inbox.open && element && !element.open) { setLimit(20); element.showModal(); }
    else if (!inbox.open && element?.open) element.close();
    if (inbox.open) document.body.style.overflow = 'hidden';
    return () => { if (element?.open) element.close(); document.body.style.overflow = overflow; };
  }, [inbox.open]);

  return <>
    <div className={styles.dock} aria-label="Follow-up reminders">
      <button type="button" onClick={inbox.show}><Bell size={17} />Follow-ups{inbox.leads.length ? ` (${inbox.leads.length})` : ''}</button>
      <button type="button" onClick={inbox.enableSound}><Volume2 size={16} />{inbox.soundBlocked || !inbox.soundEnabled ? 'Enable alarm sound' : 'Test sound'}</button>
      {inbox.soundEnabled && <button type="button" aria-label="Pause alarm sound" onClick={inbox.pauseSound}><VolumeX size={16} /></button>}
      {inbox.error && <p role="status">{inbox.error} <button type="button" onClick={inbox.show}>Retry</button></p>}
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="follow-up-title" aria-describedby="follow-up-description" onCancel={inbox.dismiss}>
      <header className={styles.heading}>
        <span className={styles.bell}><BellRing size={24} /></span>
        <div><span className={styles.eyebrow}>YOUR FIRST PRIORITY</span><h2 id="follow-up-title">Follow-ups to take today</h2></div>
        <button type="button" className={styles.iconButton} aria-label="Close follow-ups" onClick={inbox.dismiss}><X size={20} /></button>
      </header>
      <div className={styles.body}>
        <p id="follow-up-description">{inbox.team ? "Your team's" : 'Your'} scheduled leads appear first whenever you open CRM. All times are in IST.</p>
        <div className={styles.summary} aria-live="polite"><strong>{inbox.leads.length - today} overdue</strong><span>{today} still due today</span></div>
        <div className={styles.sound}>
          <button type="button" onClick={inbox.stopSound}><VolumeX size={16} />Stop alarm</button>
          <button type="button" onClick={inbox.enableSound}><Volume2 size={16} />{inbox.soundBlocked || !inbox.soundEnabled ? 'Enable alarm sound' : 'Test sound'}</button>
        </div>
        {inbox.soundBlocked && <p className={styles.hint} role="status">Tap Enable alarm sound once to allow sound in this browser. Your follow-up list is ready.</p>}
        {inbox.error && <p className={styles.error} role="alert">{inbox.error}</p>}
        {!inbox.leads.length && <p role="status">{inbox.loading ? 'Checking your follow-ups…' : 'You have no pending follow-ups for today.'}</p>}
        <ol className={styles.list}>{inbox.leads.slice(0, limit).map(lead => <li key={`${lead.id}:${lead.dueAt}`}>
          <div className={styles.leadCopy}><span className={styles.status} data-overdue={followUpPriority(lead.dueAt, inbox.asOf) === 'overdue'}>{followUpPriority(lead.dueAt, inbox.asOf) === 'overdue' ? 'Overdue' : 'Today'}</span><h3>{lead.name}</h3><p>{lead.company || lead.machineInterest || 'Customer enquiry'}</p><time dateTime={lead.dueAt}>{new Date(lead.dueAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST</time>{inbox.team && <small>Assigned to: {lead.assigneeName || 'Unassigned'}</small>}</div>
          <Link className={styles.openLead} href={`/admin/follow-ups?lead=${encodeURIComponent(lead.id)}`} onClick={inbox.dismiss}>Take follow-up <ArrowRight size={16} /></Link>
        </li>)}</ol>
        {inbox.leads.length > limit && <button type="button" className={styles.more} onClick={() => setLimit(value => value + 20)}>Show more ({inbox.leads.length - limit} remaining)</button>}
      </div>
      <footer className={styles.footer}><button type="button" disabled={inbox.loading} onClick={inbox.show}><RefreshCw size={16} />Refresh</button><button type="button" onClick={inbox.snooze}><Clock size={16} />Snooze 10 min</button><Link href="/admin/follow-ups?tab=today" onClick={inbox.dismiss}>Open follow-up queue <ArrowRight size={16} /></Link></footer>
    </dialog>
  </>;
}
