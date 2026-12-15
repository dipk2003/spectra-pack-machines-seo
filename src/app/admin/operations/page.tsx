import { redirect,notFound } from 'next/navigation';
import { getAdminRequestContext } from '@/lib/admin-auth';
import OperationsWorkspace from '@/components/admin/OperationsWorkspace';
export const dynamic='force-dynamic';
export default async function OperationsPage(){const viewer=await getAdminRequestContext();if(!viewer)redirect('/admin/login');if(!viewer.canManageTeam)notFound();return <OperationsWorkspace/>;}
