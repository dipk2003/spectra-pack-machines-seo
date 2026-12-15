import { notFound,redirect } from 'next/navigation';
import { getAdminRequestContext } from '@/lib/admin-auth';
import MachineDrawingWorkspace from '@/components/admin/MachineDrawingWorkspace';
export const dynamic='force-dynamic';
export default async function MachineDrawingsPage(){const viewer=await getAdminRequestContext();if(!viewer)redirect('/admin/login');if(!viewer.canManageTeam)notFound();return <MachineDrawingWorkspace/>;}
