export type FollowUpReminder = { id: string; name: string; company: string; machineInterest: string; dueAt: string };
export type StartupFollowUp = FollowUpReminder & { assignedTo: string; assigneeName: string };
export const FOLLOW_UP_TIME_ZONE = 'Asia/Kolkata';
/** Half-open IST calendar day, independent of the computer/server timezone. */
export function followUpDayBounds(now = Date.now()) {
  if (!Number.isFinite(now)) throw new RangeError('Invalid follow-up date.');
  const day = 86_400_000, offset = 330 * 60_000;
  const start = Math.floor((now + offset) / day) * day - offset;
  return { start, end: start + day };
}
export function followUpPriority(dueAt: string | null | undefined, now = Date.now()): 'overdue' | 'today' | 'upcoming' | null {
  const due = Date.parse(dueAt || '');
  if (!Number.isFinite(due) || !Number.isFinite(now)) return null;
  if (due <= now) return 'overdue';
  return due < followUpDayBounds(now).end ? 'today' : 'upcoming';
}
export type ReminderReceipt = { attempts: number; nextAt: number; expiresAt: number };
export const REMINDER_REPEAT_MS = 15 * 60_000;
export const reminderKey = (lead: Pick<FollowUpReminder, 'id' | 'dueAt'>) => `${lead.id}:${lead.dueAt}`;
export function shouldAnnounceReminder(lead: FollowUpReminder, receipt: ReminderReceipt | undefined, now = Date.now()) {
  const due = Date.parse(lead.dueAt);
  return Number.isFinite(due) && due <= now && due >= now - 86_400_000 &&
    (!receipt || (receipt.attempts < 2 && Number.isFinite(receipt.nextAt) && receipt.nextAt <= now));
}
export function announcedReceipt(previous: ReminderReceipt | undefined, now = Date.now()): ReminderReceipt {
  const attempts = (previous?.attempts || 0) + 1;
  return { attempts, nextAt: attempts >= 2 ? Number.MAX_SAFE_INTEGER : now + REMINDER_REPEAT_MS, expiresAt: now + 2 * 86_400_000 };
}
export function readReminderReceipts(raw: string | null, now = Date.now()): Record<string, ReminderReceipt> {
  try {
    const data: unknown = JSON.parse(raw || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([key, value]) => {
      const r = value as ReminderReceipt;
      return key.length < 160 && r && Number.isFinite(r.expiresAt) && r.expiresAt > now &&
        Number.isInteger(r.attempts) && r.attempts >= 0 && r.attempts <= 2 && Number.isFinite(r.nextAt);
    }).slice(-500));
  } catch { return {}; }
}
export function istDateTimeInput(iso: string) {
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) ? new Date(date.getTime() + 330 * 60_000).toISOString().slice(0, 16) : '';
}
export function parseIstDateTime(input: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) throw new Error('Choose a valid date and time in IST.');
  const date = new Date(`${input}:00+05:30`);
  if (!Number.isFinite(date.getTime()) || istDateTimeInput(date.toISOString()) !== input) throw new Error('Choose a valid date and time in IST.');
  return date.toISOString();
}
