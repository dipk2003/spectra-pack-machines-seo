import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {MACHINE_DRAWING_EXAMPLES,MACHINE_DRAWING_FIELDS,machineDrawingViews,machineDrawingSvg,validateMachineDrawing} from '../src/lib/machine-drawing';
import {createMachineDrawingPdf} from '../src/lib/machine-drawing-pdf';
import {machineIsometric,machineIsometricSvg} from '../src/lib/machine-isometric';
import {announcedReceipt,shouldAnnounceReminder,reminderKey,readReminderReceipts,istDateTimeInput,parseIstDateTime} from '../src/lib/follow-up-reminders';
async function main(){
  const now=Date.parse('2026-12-15T05:00:00Z'),lead={id:'example',name:'Local test',company:'',machineInterest:'',dueAt:new Date(now-1000).toISOString()};
  assert(shouldAnnounceReminder(lead,undefined,now));
  const first=announcedReceipt(undefined,now);assert(!shouldAnnounceReminder(lead,first,now+14*60_000));assert(shouldAnnounceReminder(lead,first,now+15*60_000));
  const second=announcedReceipt(first,now+15*60_000);assert(!shouldAnnounceReminder(lead,second,now+60*60_000));
  assert(!shouldAnnounceReminder({...lead,dueAt:new Date(now+1000).toISOString()},undefined,now));
  assert(!shouldAnnounceReminder({...lead,dueAt:new Date(now-86_400_001).toISOString()},undefined,now));
  assert.notEqual(reminderKey(lead),reminderKey({...lead,dueAt:new Date(now).toISOString()}));
  assert.deepEqual(readReminderReceipts('{broken',now),{});assert.deepEqual(readReminderReceipts(JSON.stringify({bad:{attempts:99,nextAt:0,expiresAt:now+1000},expired:{attempts:1,nextAt:0,expiresAt:now-1}}),now),{});
  assert.equal(parseIstDateTime('2026-12-15T00:15'),'2026-12-14T18:45:00.000Z');assert.equal(istDateTimeInput('2026-12-14T18:45:00Z'),'2026-12-15T00:15');
  for(const invalid of ['2026-02-30T10:00','2026-12-15T25:00','not a date','2026-12-15T10:00Z'])assert.throws(()=>parseIstDateTime(invalid));
  await mkdir('.tmp/drawing-review',{recursive:true});
  for(const family of ['web-sealer','l-sealer'] as const){
    const spec=validateMachineDrawing({...MACHINE_DRAWING_EXAMPLES[family]});
    for(const view of machineDrawingViews(spec))for(const shape of view.shapes){
      const points=shape.kind==='rect'?[[shape.x,shape.y],[shape.x+shape.width,shape.y+shape.height]]:[[shape.x1,shape.y1],[shape.x2,shape.y2]];
      for(const [x,y] of points)assert(x>=0&&y>=0&&x<=view.width&&y<=view.height,`${family} ${view.name}: geometry outside view`);
    }
    assert(machineDrawingSvg(spec).includes('SPECTRA PACK MACHINES'));
    const iso=machineIsometric(spec);assert(iso.faces.length>150);assert(iso.dimensions.some(d=>d.label.includes(String(iso.total))));
    for(const face of iso.faces)for(const point of face.points)for(const n of point)assert(Number.isFinite(n));
    assert(machineIsometricSvg(spec).includes('ISOMETRIC MACHINE ARRANGEMENT'));
    for(const [key,,min,max] of MACHINE_DRAWING_FIELDS){assert.throws(()=>validateMachineDrawing({...spec,[key]:min-1}));assert.throws(()=>validateMachineDrawing({...spec,[key]:max+1}));assert.throws(()=>validateMachineDrawing({...spec,[key]:NaN}));assert.throws(()=>validateMachineDrawing({...spec,[key]:'900'}));}
    for(const bad of [{openingHeight:spec.packHeight},{beltWidth:spec.packWidth},{sealWidth:spec.packWidth},{tunnelWidth:spec.openingWidth},{tunnelHeight:spec.conveyorHeight},{family:'filling'},{revision:'A\nB'},{project:'x'.repeat(65)}])assert.throws(()=>validateMachineDrawing({...spec,...bad}));
    const injected=validateMachineDrawing({...spec,project:'<script>alert(1)</script>'});assert(!machineDrawingSvg(injected).includes('<script>'));
    const bytes=await createMachineDrawingPdf(spec),pdf=await PDFDocument.load(bytes);assert.equal(pdf.getPageCount(),4);assert.equal(pdf.getAuthor(),'Spectra Pack Machines');
    for(const page of pdf.getPages()){assert(Math.abs(page.getWidth()-1190.55)<.1);assert(Math.abs(page.getHeight()-841.89)<.1);}
    await writeFile(`.tmp/drawing-review/${family}-sample.pdf`,bytes);
  }
  console.log('Passed: due/15-minute repeat/stop, reschedule identity, stale receipts, IST rollover and invalid dates; both machine families, dimension bounds, fit checks, isometric geometry, SVG escaping, four-sheet A3 PDF export and metadata. No production leads or notifications sent.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
