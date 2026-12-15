import { NextRequest, NextResponse } from 'next/server';
import { getAdminRequestContext } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { CRM_PRIVATE_HEADERS, crmErrorResponse, crmUnauthorizedResponse } from '@/lib/crm-http';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export async function GET(req: NextRequest) {
  const viewer = await getAdminRequestContext(req);
  if (!viewer) return crmUnauthorizedResponse();
  try {
    const db = getSupabaseAdmin(), now = new Date(), since = new Date(now.getTime() - 86_400_000).toISOString();
    const fields = 'id,name,company,machine_interest,next_follow_up_at';
    const own = () => db.from('leads').select(fields).eq('assigned_to', viewer.userId).not('status', 'in', '(won,lost,spam)');
    const reminders = await own().gte('next_follow_up_at', since).lte('next_follow_up_at', now.toISOString()).order('next_follow_up_at').limit(100);
    if (reminders.error) throw reminders.error;
    const map = (row: {id:string;name:string;company:string|null;machine_interest:string|null;next_follow_up_at:string|null}) => ({id:row.id,name:row.name,company:row.company||'',machineInterest:row.machine_interest||'',dueAt:row.next_follow_up_at});
    if (req.nextUrl.searchParams.get('mode') === 'alarms') return NextResponse.json({userId:viewer.userId,asOf:now.toISOString(),reminders:(reminders.data||[]).map(map)}, {headers:CRM_PRIVATE_HEADERS});
    const [overdue,upcoming,missing] = await Promise.all([
      own().lt('next_follow_up_at', now.toISOString()).order('next_follow_up_at').limit(100),
      own().gte('next_follow_up_at', now.toISOString()).lte('next_follow_up_at',new Date(now.getTime()+7*86_400_000).toISOString()).order('next_follow_up_at').limit(100),
      db.from('leads').select('id,name,company,machine_interest').eq('assigned_to',viewer.userId).not('status','in','(won,lost,spam)').is('next_follow_up_at',null).order('created_at',{ascending:false}).limit(50),
    ]);
    if(overdue.error||upcoming.error||missing.error)throw new Error('Follow-up queue unavailable');
    return NextResponse.json({userId:viewer.userId,asOf:now.toISOString(),reminders:(reminders.data||[]).map(map),overdue:(overdue.data||[]).map(map),upcoming:(upcoming.data||[]).map(map),missing:(missing.data||[]).map(row=>({...map({...row,next_follow_up_at:null}),dueAt:null})),limits:{overdue:100,upcoming:100,missing:50}}, {headers:CRM_PRIVATE_HEADERS});
  } catch(error) { return crmErrorResponse(error); }
}
