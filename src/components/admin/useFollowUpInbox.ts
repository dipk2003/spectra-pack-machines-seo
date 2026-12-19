'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { announcedReceipt, followUpDayBounds, readReminderReceipts, reminderKey, shouldAnnounceReminder, type StartupFollowUp } from '@/lib/follow-up-reminders';
import { readCrmRevision } from '@/lib/crm-workspace-loader';
import '@/lib/crm-native';

export function useFollowUpInbox(userId: string) {
  const [leads, setLeads] = useState<StartupFollowUp[]>([]);
  const [open, setOpen] = useState(false), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const [team, setTeam] = useState(false), [asOf, setAsOf] = useState(Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true), [soundBlocked, setSoundBlocked] = useState(false);
  const context = useRef<AudioContext | null>(null), tones = useRef<OscillatorNode[]>([]);
  const soundTimer = useRef<ReturnType<typeof setTimeout>>(), soundGeneration = useRef(0);
  const shouldOpen = useRef(true), snoozedUntil = useRef(0), awayAt = useRef(0), lastPresented = useRef(0);
  const soundAllowed = useRef(true), refresh = useRef<() => void>(() => undefined);
  const forceRefresh = useRef(false), explicitOpen = useRef(false);
  const changeVersion = useRef(0);
  const memoryReceipts = useRef<ReturnType<typeof readReminderReceipts>>({});
  const receiptKey = `spm-follow-up-receipts-v1:${userId}`, soundKey = `spm-follow-up-sound-v1:${userId}`;
  const stopSound = useCallback(() => {
    soundGeneration.current++;
    clearTimeout(soundTimer.current);
    for (const tone of tones.current) try { tone.stop(); tone.disconnect(); } catch { /* Already stopped. */ }
    tones.current = [];
    void context.current?.suspend().catch(() => undefined);
  }, []);
  const ring = useCallback(() => {
    if (!soundAllowed.current) return;
    stopSound();
    const generation = soundGeneration.current;
    try {
      context.current ||= new AudioContext();
      const audio = context.current;
      if (audio.state !== 'running') setSoundBlocked(true);
      void audio.resume().then(() => {
        if (generation !== soundGeneration.current || document.hidden || !soundAllowed.current) return;
        setSoundBlocked(false);
        const start = audio.currentTime;
        for (let n = 0; n < 12; n++) for (const [offset, frequency] of [[0, 740], [0.22, 980]]) {
          const tone = audio.createOscillator(), gain = audio.createGain(), at = start + n * 1.3 + offset;
          tone.frequency.value = frequency;
          gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(0.13, at + 0.025); gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
          tone.connect(gain); gain.connect(audio.destination); tone.start(at); tone.stop(at + 0.2); tones.current.push(tone);
        }
        soundTimer.current = setTimeout(stopSound, 16_000);
      }).catch(() => setSoundBlocked(true));
    } catch { setSoundBlocked(true); }
  }, [stopSound]);
  useEffect(() => {
    try { soundAllowed.current = localStorage.getItem(soundKey) !== 'paused'; } catch { /* Sound still works without storage. */ }
    setSoundEnabled(soundAllowed.current);
    return () => { stopSound(); void context.current?.close().catch(() => undefined); context.current = null; };
  }, [soundKey, stopSound]);

  useEffect(() => {
    let active = true, request: AbortController | null = null;
    let inFlight = false, revision = '', lastFullAt = 0, clockOffset = 0;
    let cached: { leads: StartupFollowUp[]; canViewAllLeads: boolean; asOf: string } | null = null;
    let nativeForeground = window.SpectraCRM?.state.foreground;
    const visible = () => !document.hidden && window.SpectraCRM?.state.foreground !== false;
    const load = async () => {
      if (inFlight || !visible()) return;
      inFlight = true; setLoading(true);
      const version = changeVersion.current;
      const controller = new AbortController(); request = controller;
      const timeout = setTimeout(() => controller.abort(), 20_000);
      try {
        const nextRevision = await readCrmRevision(controller.signal);
        if (!nextRevision.startsWith(`${userId}:`)) throw new Error('CRM access changed. Reload to check follow-ups.');
        let data = cached;
        const newDay = cached && followUpDayBounds(Date.now() + clockOffset).start !== followUpDayBounds(Date.parse(cached.asOf)).start;
        if (!data || forceRefresh.current || revision !== nextRevision || Date.now() - lastFullAt >= 300_000 || newDay) {
          const response = await fetch('/api/crm/follow-ups?mode=startup', { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
          const value = await response.json();
          if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? 'Sign in again to check follow-ups.' : 'Follow-ups could not load. Check your connection and retry.');
          if (value.userId !== userId || !Array.isArray(value.leads) || !Number.isFinite(Date.parse(value.asOf))) throw new Error('CRM access changed. Reload to check follow-ups.');
          data = value; cached = value; revision = nextRevision; lastFullAt = Date.now(); clockOffset = Date.parse(value.asOf) - Date.now(); forceRefresh.current = false;
        }
        if (!active || controller.signal.aborted) return;
        if (version !== changeVersion.current) { forceRefresh.current = true; return; }
        if (!data) return;
        const next = data.leads, now = Date.now() + clockOffset;
        setLeads(next); setAsOf(now); setTeam(Boolean(data.canViewAllLeads)); setError('');
        if (!next.length) { setOpen(false); stopSound(); }
        if (!visible()) return;
        const presentOpening = shouldOpen.current || (snoozedUntil.current > 0 && Date.now() >= snoozedUntil.current);
        const explicit = explicitOpen.current; explicitOpen.current = false;
        shouldOpen.current = false;
        if (Date.now() < snoozedUntil.current) return;
        snoozedUntil.current = 0;
        // Scheduled receipts are separate from the opening queue: previous dismissal
        // never prevents a pending lead appearing when CRM is opened again.
        const present = () => {
          if (!active) return;
          let previous = memoryReceipts.current;
          try { previous = { ...previous, ...readReminderReceipts(localStorage.getItem(receiptKey)) }; } catch { /* Use memory if storage is blocked. */ }
          const fresh = next.filter(lead => lead.assignedTo === userId && shouldAnnounceReminder(lead, previous[reminderKey(lead)], now));
          for (const lead of fresh) previous[reminderKey(lead)] = announcedReceipt(previous[reminderKey(lead)], now);
          memoryReceipts.current = previous;
          try { localStorage.setItem(receiptKey, JSON.stringify(previous)); } catch { /* Visual queue never depends on storage permission. */ }
          if (explicit || next.length && (presentOpening || fresh.length)) {
            if (new URLSearchParams(location.search).has('lead') && !explicit) return;
            lastPresented.current = Date.now(); setOpen(true);
            if (next.length && (presentOpening || !window.SpectraCRM?.state.notifications)) ring();
            if (fresh.length && !window.SpectraCRM && 'Notification' in window && Notification.permission === 'granted') try {
              const note = new Notification('Spectra Pack: follow-up due', { body: `${fresh.length} assigned follow-up(s) are due. Open your CRM queue.`, tag: `spm-follow-up:${userId}`, icon: '/favicon.png' });
              note.onclick = () => { window.focus(); window.location.assign('/admin/follow-ups?tab=today'); note.close(); };
            } catch { /* The opening queue remains available. */ }
          }
        };
        if (navigator.locks) await navigator.locks.request(`spm-follow-up:${userId}`, { ifAvailable: true }, lock => { if (lock) present(); });
        else present();
      } catch (cause) {
        if (active) { cached = null; revision = ''; setLeads([]); setOpen(false); stopSound(); setError(cause instanceof Error && cause.name !== 'AbortError' ? cause.message : 'Follow-up check timed out. Retry when online.'); }
      } finally {
        clearTimeout(timeout); inFlight = false;
        if (active) { setLoading(false); if (version !== changeVersion.current) void load(); }
      }
    };
    refresh.current = () => { void load(); };
    const reopen = () => {
      if (!visible()) return;
      if (Date.now() - lastPresented.current > 2_000) shouldOpen.current = true;
      void load();
    };
    const visibility = () => { if (document.hidden) { awayAt.current = Date.now(); stopSound(); } else reopen(); };
    const blur = () => { awayAt.current = Date.now(); };
    const focus = () => { if (awayAt.current && Date.now() - awayAt.current >= 60_000) reopen(); else void load(); awayAt.current = 0; };
    const native = () => {
      const foreground = window.SpectraCRM?.state.foreground;
      if (foreground === false) stopSound();
      else if (nativeForeground === false) reopen();
      nativeForeground = foreground;
    };
    const changed = () => { changeVersion.current++; forceRefresh.current = true; void load(); };
    void load(); const timer = setInterval(() => void load(), 30_000);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('focus', focus); window.addEventListener('blur', blur); window.addEventListener('online', reopen);
    window.addEventListener('spectra-native-state', native); window.addEventListener('spectra-native-ready', native);
    window.addEventListener('spectra-follow-up-changed', changed);
    return () => {
      active = false; request?.abort(); clearInterval(timer); stopSound(); refresh.current = () => undefined;
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('focus', focus); window.removeEventListener('blur', blur); window.removeEventListener('online', reopen);
      window.removeEventListener('spectra-native-state', native); window.removeEventListener('spectra-native-ready', native);
      window.removeEventListener('spectra-follow-up-changed', changed);
    };
  }, [userId, receiptKey, ring, stopSound]);

  return {
    leads, open, loading, error, team, asOf, soundEnabled, soundBlocked, stopSound,
    show: () => { explicitOpen.current = true; forceRefresh.current = true; shouldOpen.current = true; snoozedUntil.current = 0; refresh.current(); },
    dismiss: () => { shouldOpen.current = false; explicitOpen.current = false; setOpen(false); stopSound(); },
    snooze: () => { snoozedUntil.current = Date.now() + 10 * 60_000; setOpen(false); stopSound(); },
    enableSound: () => {
      soundAllowed.current = true; setSoundEnabled(true);
      try { localStorage.removeItem(soundKey); } catch { /* Optional preference. */ }
      ring();
      if (!window.SpectraCRM && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission().catch(() => undefined);
    },
    pauseSound: () => { soundAllowed.current = false; setSoundEnabled(false); try { localStorage.setItem(soundKey, 'paused'); } catch { /* Optional preference. */ } stopSound(); },
  };
}
