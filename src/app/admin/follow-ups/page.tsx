import { redirect } from 'next/navigation';
import { getAdminRequestContext } from '@/lib/admin-auth';
import FollowUpWorkspace from '@/components/admin/FollowUpWorkspace';
export const dynamic='force-dynamic';
export default async function FollowUpsPage(){
  const viewer=await getAdminRequestContext();if(!viewer)redirect('/admin/login');
  return <FollowUpWorkspace canManageTeam={viewer.canManageTeam}/>;
}
