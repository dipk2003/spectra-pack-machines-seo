import { NextRequest, NextResponse } from 'next/server';
import { getAdminRequestContext } from '@/lib/admin-auth';
import { crmErrorResponse, crmHeaders, crmOriginResponse, crmUnauthorizedResponse, isTrustedCrmMutation, readCrmInput } from '@/lib/crm-http';
import { validateMachineDrawing } from '@/lib/machine-drawing';
import { createMachineDrawingPdf } from '@/lib/machine-drawing-pdf';
import { enforceMappedRateLimit } from '@/lib/rate-limit';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function POST(req:NextRequest){
  const viewer=await getAdminRequestContext(req);if(!viewer)return crmUnauthorizedResponse();
  if(!viewer.canManageTeam)return NextResponse.json({error:'Machine drawings are for admins and the developer owner.'},{status:403,headers:crmHeaders()});
  if(!isTrustedCrmMutation(req))return crmOriginResponse();
  const limit=await enforceMappedRateLimit(req,'adminWrites');if(limit.limitedResponse)return limit.limitedResponse;
  try{
    const input=await readCrmInput(req,12_000);if(input.dimensionsConfirmed!==true)return NextResponse.json({error:'Review and confirm the entered dimensions before exporting.'},{status:400,headers:crmHeaders(limit.headers)});
    let spec;try{spec=validateMachineDrawing(input);}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Invalid drawing dimensions.'},{status:400,headers:crmHeaders(limit.headers)});}
    const pdf=await createMachineDrawingPdf(spec),name=`SPM-${spec.family}-${spec.project.replace(/[^A-Za-z0-9-]+/g,'-').slice(0,45)}-Rev-${spec.revision}.pdf`;
    return new NextResponse(new Uint8Array(pdf).buffer,{headers:crmHeaders({'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${name}"`,'X-Content-Type-Options':'nosniff'})});
  }catch(error){return crmErrorResponse(error);}
}
