'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { followUpPriority, istDateTimeInput, parseIstDateTime, type StartupFollowUp } from '@/lib/follow-up-reminders';
import type { CrmLead } from '@/lib/crm-types';
import styles from './FollowUpWorkspace.module.css';

type Row = { id: string; name: string; company: string; machineInterest: string; dueAt: string | null };
type Queue = { overdue: Row[]; upcoming: Row[]; missing: Row[] };
const tabs = ['today', 'overdue', 'upcoming', 'missing'] as const;
type Tab = (typeof tabs)[number];

export default function FollowUpWorkspace({ canManageTeam }: { canManageTeam: boolean }) {
  const router = useRouter(), params = useSearchParams();
  const requestedTab = params.get('tab');
  const tab: Tab = tabs.includes(requestedTab as Tab) ? requestedTab as Tab : 'today';
  const selected = params.get('lead') || '';
  const selectedRef = useRef(selected); selectedRef.current = selected;
  const [queue, setQueue] = useState<Queue | null>(null), [today, setToday] = useState<StartupFollowUp[] | null>(null);
  const [asOf, setAsOf] = useState(Date.now()), [loading, setLoading] = useState(false);
  const [lead, setLead] = useState<CrmLead | null>(null), [leadLoading, setLeadLoading] = useState(false);
  const [detailVersion, setDetailVersion] = useState(0);
  const [date, setDate] = useState(''), [note, setNote] = useState(''), [result, setResult] = useState('attempted');
  const [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const revalidateSelection = useRef<() => void>(() => undefined);
  const accessVersion = useRef(0);
  const clearPrivateData = useCallback(() => { accessVersion.current++; setQueue(null); setToday(null); setLead(null); setNote(''); setDate(''); setMessage(''); setLeadLoading(false); }, []);

  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    const version = accessVersion.current;
    const timer = setTimeout(() => controller.abort(), 20_000);
    setLoading(true);
    try {
      const response = await fetch(tab === 'today' ? '/api/crm/follow-ups?mode=startup' : '/api/crm/follow-ups', {
        cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
      });
      if (controller.signal.aborted || version !== accessVersion.current) return;
      if (response.status === 401 || response.status === 403) clearPrivateData();
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Follow-up queue unavailable.');
      if (controller.signal.aborted || version !== accessVersion.current) return;
      if (tab === 'today') {
        if (!Array.isArray(data.leads) || !Number.isFinite(Date.parse(data.asOf))) throw new Error('Follow-up queue unavailable.');
        setToday(data.leads); setAsOf(Date.parse(data.asOf));
      } else {
        if (!Array.isArray(data.overdue) || !Array.isArray(data.upcoming) || !Array.isArray(data.missing)) throw new Error('Follow-up queue unavailable.');
        setQueue(data);
      }
      setError('');
      revalidateSelection.current();
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Follow-up queue unavailable.');
      else if (request.current === controller) setError('Follow-up check timed out. Retry when online.');
    } finally {
      clearTimeout(timer);
      if (request.current === controller) { request.current = null; setLoading(false); }
    }
  }, [tab, clearPrivateData]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => { if (!document.hidden) void refresh(); }, 60_000);
    const changed = () => { void refresh(); };
    window.addEventListener('spectra-follow-up-changed', changed);
    return () => { request.current?.abort(); request.current = null; clearInterval(timer); window.removeEventListener('spectra-follow-up-changed', changed); };
  }, [refresh]);

  useEffect(() => {
    setLead(null); setMessage('');
    if (!selected) { setLeadLoading(false); return; }
    let active = true, initialized = false, knownAccess = accessVersion.current;
    let detailRequest: AbortController | null = null;
    const load = async () => {
      detailRequest?.abort();
      const controller = new AbortController(); detailRequest = controller;
      const version = accessVersion.current;
      if (knownAccess !== version) { initialized = false; knownAccess = version; }
      if (!initialized) setLeadLoading(true);
      const timer = setTimeout(() => controller.abort(), 20_000);
      try {
        const response = await fetch(`/api/crm/leads/${encodeURIComponent(selected)}`, { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
        if (!active || controller.signal.aborted || version !== accessVersion.current) return;
        if ([401, 403, 404].includes(response.status)) {
          initialized = false; setLead(null); setNote(''); setDate(''); setMessage('');
          if (response.status === 401) clearPrivateData();
          else {
            setToday(current => current?.filter(row => row.id !== selected) || null);
            setQueue(current => current ? { overdue: current.overdue.filter(row => row.id !== selected), upcoming: current.upcoming.filter(row => row.id !== selected), missing: current.missing.filter(row => row.id !== selected) } : null);
          }
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Lead unavailable.');
        if (active && !controller.signal.aborted && version === accessVersion.current && selectedRef.current === selected) {
          setLead(data.lead);
          // Recheck access after every queue refresh without overwriting an
          // employee's unsaved conversation note or next follow-up draft.
          if (!initialized) { setDate(istDateTimeInput(data.lead.nextFollowUpAt || new Date(Date.now() + 86_400_000).toISOString())); setNote(''); initialized = true; }
        }
      } catch (cause) {
        if (active && detailRequest === controller) setError(controller.signal.aborted ? 'Selected lead check timed out. Retry when online.' : cause instanceof Error ? cause.message : 'Lead unavailable.');
      } finally { clearTimeout(timer); if (active && detailRequest === controller) setLeadLoading(false); }
    };
    revalidateSelection.current = () => { void load(); };
    void load();
    return () => { active = false; detailRequest?.abort(); revalidateSelection.current = () => undefined; };
  }, [selected, detailVersion, clearPrivateData]);

  const changed = () => { window.dispatchEvent(new Event('spectra-follow-up-changed')); };
  async function reschedule(clear = false) {
    if (!lead || busy) return;
    const version = accessVersion.current;
    setBusy(true); setMessage(''); setError('');
    try {
      const when = clear ? null : parseIstDateTime(date);
      if (when && Date.parse(when) <= Date.now()) throw new Error('Choose a future follow-up time in IST.');
      const response = await fetch(`/api/crm/leads/${lead.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nextFollowUpAt: when }) });
      if (response.status === 401 || response.status === 403) clearPrivateData();
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not save follow-up.');
      if (selectedRef.current === lead.id && version === accessVersion.current) { setLead(data.lead); setMessage(clear ? 'Next follow-up cleared. Existing sales history is retained.' : 'Next follow-up saved in IST.'); }
      changed();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Save failed.'); }
    finally { setBusy(false); }
  }

  async function logOutcome() {
    if (!lead || busy) return;
    const version = accessVersion.current;
    setBusy(true); setError(''); setMessage('');
    try {
      if (!note.trim()) throw new Error('Add the conversation or attempt result.');
      const response = await fetch(`/api/crm/leads/${lead.id}/activities`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ activityType: 'call', contactStatus: result, body: note.trim(), outcome: result === 'completed' ? 'Conversation completed' : 'Call attempted' }) });
      if (response.status === 401 || response.status === 403) clearPrivateData();
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not record outcome.');
      if (selectedRef.current === lead.id && version === accessVersion.current) { setNote(''); setMessage('Call outcome saved in lead history. Set the next follow-up below.'); }
      changed();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Save failed.'); }
    finally { setBusy(false); }
  }

  const navigate = (nextTab: Tab, id = selected) => {
    if (id && id === selected && nextTab === tab) setDetailVersion(value => value + 1);
    const search = new URLSearchParams({ tab: nextTab }); if (id) search.set('lead', id);
    router.replace(`/admin/follow-ups?${search}`, { scroll: false });
  };
  const rows: Row[] | null = tab === 'today' ? today : queue?.[tab] || null;
  const labels: Record<Tab, string> = { today: 'Today & overdue', overdue: 'My overdue', upcoming: 'My next 7 days', missing: 'My no date' };
  return <main className={styles.workspace}>
    <header><span>SALES WORK QUEUE</span><h1>Follow-ups come first.</h1><p>{canManageTeam ? 'Today & overdue shows your team’s accessible leads. The other tabs show your own assignments.' : 'Your assigned leads, with today’s appointments and overdue follow-ups first.'} Dates and times are in IST.</p><p>Keep CRM open and online for alarms. Use Enable alarm sound once if your browser asks for sound permission.</p></header>
    <div className={styles.links}><Link href="/admin/leads?view=due-today">Today&apos;s CRM leads</Link><Link href="/admin/leads?view=no-follow-up">Missing next step</Link>{canManageTeam && <><Link href="/admin/operations">Team action centre</Link><Link href="/admin/machine-drawings">Machine PDF drawings</Link></>}</div>
    {error && <p className={styles.error} role="alert">{error}</p>}{message && <p className={styles.success} role="status">{message}</p>}
    <div className={styles.columns}><section>
      <div className={styles.tabs}>{tabs.map(key => <button type="button" disabled={busy} aria-pressed={tab === key} key={key} onClick={() => navigate(key)}>{labels[key]}{key === 'today' ? today ? ` (${today.length})` : '' : queue ? ` (${queue[key].length})` : ''}</button>)}<button type="button" disabled={loading} onClick={() => void refresh()}>{loading ? 'Refreshing…' : 'Refresh'}</button></div>
      {!rows ? <p>{error ? 'The queue is unavailable. Use Refresh to retry.' : 'Loading your follow-ups…'}</p> : rows.length === 0 ? <p className={styles.empty}>No leads in this queue.</p> : <div className={styles.rows}>{rows.map(row => <button type="button" disabled={busy} key={row.id} aria-pressed={selected === row.id} onClick={() => navigate(tab, row.id)}><strong>{row.name}</strong><span>{row.company || row.machineInterest || 'Machine enquiry'}</span><time>{row.dueAt ? `${tab === 'today' ? followUpPriority(row.dueAt, asOf) === 'overdue' ? 'Overdue · ' : 'Today · ' : ''}${new Date(row.dueAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST` : 'No next follow-up date'}</time>{tab === 'today' && canManageTeam && <small>Assigned to: {(row as StartupFollowUp).assigneeName || 'Unassigned'}</small>}</button>)}</div>}
      <small>{tab === 'today' ? 'All accessible follow-ups scheduled up to the end of today, including older overdue leads.' : 'Personal queues show up to 100 overdue, 100 upcoming and 50 unscheduled leads. Full history remains in Sales CRM.'}</small>
    </section><section className={styles.detail} aria-label="Follow-up details">
      {!lead ? <><p>{leadLoading ? 'Loading selected lead…' : selected ? 'The selected lead is unavailable. Choose an accessible lead from the queue.' : 'Select a lead to record the result or schedule the next follow-up.'}</p>{selected && !leadLoading && <button type="button" onClick={() => setDetailVersion(value => value + 1)}>Retry selected lead</button>}</> : <>
        <h2>{lead.name}</h2><p>{lead.company} {lead.machineInterest}</p><p><strong>Stage:</strong> {lead.status}</p><div className={styles.links}>{lead.phone && <a href={`tel:${lead.phone.replace(/[^+\d]/g, '')}`}>Call customer</a>}<Link href={`/admin/leads?lead=${encodeURIComponent(lead.id)}`}>Full lead workspace</Link></div>
        <h3>Call outcome</h3><label>Result<select value={result} onChange={event => setResult(event.target.value)}><option value="attempted">Attempted / no conversation</option><option value="completed">Conversation completed</option></select></label><label>Work note<textarea value={note} maxLength={4000} onChange={event => setNote(event.target.value)} placeholder="Requirement confirmed, quotation discussed, no answer…" /></label><button disabled={busy || !note.trim()} onClick={() => void logOutcome()}>Save call outcome</button>
        <h3>Next follow-up</h3><label>Date and time (IST)<input type="datetime-local" value={date} onChange={event => setDate(event.target.value)} /></label><div className={styles.links}><button disabled={busy} onClick={() => void reschedule()}>Save next follow-up</button><button disabled={busy || !lead.nextFollowUpAt} onClick={() => void reschedule(true)}>Clear next date</button></div>
      </>}
    </section></div>
  </main>;
}
