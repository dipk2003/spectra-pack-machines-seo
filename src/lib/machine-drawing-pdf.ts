import { PDFDocument, StandardFonts, rgb, degrees, type PDFPage, type PDFFont, type PDFImage } from 'pdf-lib';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { MACHINE_DRAWING_FIELDS, machineDrawingViews, type MachineDrawingSpec, type MachineView } from './machine-drawing';
import { machineIsometric,projectIso,type Point3 } from './machine-isometric';

const green=rgb(.02,.25,.18),gold=rgb(.62,.45,.13),gray=rgb(.4,.45,.43),blue=rgb(.18,.4,.6);
const PAPER:[number,number]=[1190.55,841.89]; // A3 landscape, points.
const PT_MM=72/25.4;
const ascii=(value:string)=>value.replace(/[^\x20-\x7e]/g,'-');
export async function createMachineDrawingPdf(spec:MachineDrawingSpec){
  const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
  doc.setTitle(`${spec.project} - ${spec.family} - dimensional layout`);doc.setAuthor('Spectra Pack Machines');doc.setSubject('Parametric general arrangement; engineering review required');doc.setCreator('Spectra Pack Machines CRM drawing workspace');
  let logo;try{logo=await doc.embedPng(await readFile(path.join(process.cwd(),'public/images/brand/spectra-logo.png')));}catch{/* Text branding remains in the drawing. */}
  const total=spec.infeedLength+spec.sealerLength+spec.transferLength+spec.tunnelLength+spec.outfeedLength;
  const views=machineDrawingViews(spec),date=new Date().toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata'});
  renderIsometricSheet(doc,spec,font,bold,logo,date);
  const text=(page:PDFPage,value:string,x:number,y:number,size=10,strong=false,color=green)=>page.drawText(ascii(value),{x,y,size,font:strong?bold:font,color});
  const line=(p:PDFPage,x1:number,y1:number,x2:number,y2:number,color=green,width=.7)=>p.drawLine({start:{x:x1,y:y1},end:{x:x2,y:y2},thickness:width,color});
  for(let index=0;index<views.length;index++){
    const view=views[index],page=doc.addPage(PAPER),W=PAPER[0],H=PAPER[1];
    page.drawRectangle({x:25,y:25,width:W-50,height:H-50,borderColor:green,borderWidth:1});
    if(logo){const size=logo.scaleToFit(165,55);page.drawImage(logo,{x:42,y:H-91,width:size.width,height:size.height});}
    text(page,'SPECTRA PACK MACHINES',235,H-57,23,true);text(page,'Web sealers with shrink tunnel | L-sealers',237,H-78,11,false,gray);
    text(page,`DRAWING: ${spec.drawingNo||`SPM-${spec.family==='web-sealer'?'WS':'LS'}-${spec.revision}`}`,W-290,H-53,11,true);text(page,`DATE (IST): ${date}    SHEET ${index+2}/4`,W-290,H-73,10);
    line(page,25,H-108,W-25,H-108,green,1.1);
    text(page,spec.project,45,H-135,17,true);text(page,view.name,45,H-156,10,true,gray);
    const denominator=[2,5,10,15,20,25,30,40,50,75,100].find(n=>view.width*PT_MM/n<940&&view.height*PT_MM/n<315)||Math.ceil(Math.max(view.width*PT_MM/940,view.height*PT_MM/315));
    const scale=PT_MM/denominator,ox=110+(940-view.width*scale)/2,oy=H-205;
    renderView(page,view,scale,ox,oy,font,bold);
    text(page,`SCALE 1:${denominator} AT A3 | ALL DIMENSIONS IN mm | Print at 100%, do not fit to page`,45,278,10,true);
    line(page,25,262,W-25,262,green,1);
    const rows=[...MACHINE_DRAWING_FIELDS.map(([key,label])=>[label,`${spec[key]} mm`]),['Overall line length',`${total} mm`]];
    for(let col=0;col<3;col++)for(let row=0;row<7;row++){
      const entry=rows[col*7+row];if(!entry)continue;const x=45+col*365,y=240-row*20;
      text(page,entry[0],x,y,9,false,gray);text(page,entry[1],x+235,y,9,true);
    }
    line(page,25,91,W-25,91,green,1);
    text(page,'FOR DIMENSION REVIEW / GENERAL ARRANGEMENT',45,73,10,true,gold);
    text(page,'Layout follows entered dimensions. Guards, heaters, film path, drives, materials, tolerances and electrical design require engineering approval.',45,56,9,false,gray);
    text(page,'spectrapackmachines.com | +91 93704 40729 | info@spectrapackmachines.com',45,39,9);
    text(page,`REV ${spec.revision}`,W-130,53,13,true);
  }
  return doc.save();
}
function renderIsometricSheet(doc:PDFDocument,s:MachineDrawingSpec,font:PDFFont,bold:PDFFont,logo:PDFImage|undefined,date:string){
  const p=doc.addPage(PAPER),[W,H]=PAPER,scene=machineIsometric(s),b=scene.bounds;
  const text=(value:string,x:number,y:number,size=10,strong=false,color=green)=>p.drawText(ascii(value),{x,y,size,font:strong?bold:font,color});
  const line=(x1:number,y1:number,x2:number,y2:number,color=green,w=.7)=>p.drawLine({start:{x:x1,y:y1},end:{x:x2,y:y2},color,thickness:w});
  p.drawRectangle({x:25,y:25,width:W-50,height:H-50,borderColor:green,borderWidth:1});
  if(logo){const l=logo.scaleToFit(165,55);p.drawImage(logo,{x:42,y:H-91,width:l.width,height:l.height});}
  text('SPECTRA PACK MACHINES',235,H-57,23,true);text(`${s.family==='web-sealer'?'WEB SEALER':'L-SEALER'} WITH SHRINK TUNNEL`,237,H-79,11);
  text('ISOMETRIC MACHINE ARRANGEMENT',W-335,H-55,12,true);text(`REV ${s.revision} | ${date} IST | SHEET 1/4`,W-335,H-77,10);
  line(25,H-108,W-25,H-108,green,1);text(s.project,45,H-136,16,true);
  const scale=Math.min(760/(b.maxX-b.minX),435/(b.maxY-b.minY)),ox=220+(760-(b.maxX-b.minX)*scale)/2,oy=H-183;
  const point=(a:Point3)=>{const [u,v]=projectIso(a);return [ox+(u-b.minX)*scale,oy-(v-b.minY)*scale];};
  const polygon=(points:Point3[],shade:number)=>{const q=points.map(point),path=q.map(([x,y],i)=>`${i?'L':'M'} ${x.toFixed(3)} ${(H-y).toFixed(3)}`).join(' ')+' Z';p.drawSvgPath(path,{x:0,y:H,color:rgb(shade,shade,shade),borderColor:green,borderWidth:.65});};
  for(const face of scene.faces)polygon(face.points,face.shade);polygon(scene.opening,1);
  // Dimension arrows are derived from the same 3D points as the outline.
  for(const d of scene.dimensions){const a=point(d.from),z=point(d.to),dx=z[0]-a[0],dy=z[1]-a[1],length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
    line(a[0],a[1],z[0],z[1],gray,.5);
    for(const [q,sign] of [[a,1],[z,-1]] as const){line(q[0],q[1],q[0]+sign*ux*6-uy*2,q[1]+sign*uy*6+ux*2,gray,.65);line(q[0],q[1],q[0]+sign*ux*6+uy*2,q[1]+sign*uy*6-ux*2,gray,.65);}
    let angle=Math.atan2(dy,dx)*180/Math.PI;if(angle>90)angle-=180;if(angle< -90)angle+=180;
    const width=font.widthOfTextAtSize(d.label,9);p.drawText(d.label,{x:(a[0]+z[0])/2-Math.cos(angle*Math.PI/180)*width/2-uy*8,y:(a[1]+z[1])/2-Math.sin(angle*Math.PI/180)*width/2+ux*8,size:9,font,color:green,rotate:degrees(angle)});
  }
  const labelPositions:[[number,number],[number,number],[number,number],[number,number],[number,number],[number,number]]=[[45,650],[920,650],[45,530],[920,530],[45,390],[920,390]];
  scene.labels.forEach((label,i)=>{const [x,y]=labelPositions[i],target=point(label.target),left=x<500,labelWidth=font.widthOfTextAtSize(label.text,9),startX=left?x+labelWidth+6:x-6,startY=y-2,elbowX=left?Math.max(startX+12,target[0]-45):Math.min(startX-12,target[0]+45);
    text(label.text,x,y,9,true);line(startX,startY,elbowX,startY,gray,.55);line(elbowX,startY,target[0],target[1],gray,.55);p.drawCircle({x:target[0],y:target[1],size:1.7,color:green});
  });
  line(25,180,W-25,180,green,1);
  text('DIMENSION REGISTER - ALL VALUES IN mm',45,160,10,true);
  text(`OVERALL: ${scene.total} (L) x ${scene.width} (W) x ${scene.height} (H)`,45,140,10);
  text(`SEALING AREA: ${s.sealLength} x ${s.sealWidth}`,45,121,10);
  text(`HEATING CHAMBER: ${s.chamberLength} | MODULE: ${s.tunnelLength}`,45,102,10);
  text(`WINDOW: ${s.openingWidth} (W) x ${s.openingHeight} (H) | BELT LEVEL: ${s.conveyorHeight}`,45,83,10);
  const x=620,y=58,w=W-x-25,h=108;p.drawRectangle({x,y,width:w,height:h,borderColor:green,borderWidth:.7});
  text(`DRAWING NO: ${s.drawingNo||`SPM-${s.family==='web-sealer'?'WS':'LS'}-${s.revision}`}`,x+12,y+88,10,true);text(`CUSTOMER: ${s.customer||'To be confirmed'}`,x+12,y+68,9);
  text(`DRAWN BY: ${s.drawnBy||'Not recorded'}`,x+12,y+48,9);text(`CHECKED BY: ${s.checkedBy||'Pending review'}`,x+255,y+48,9);
  text('FOR DIMENSION REVIEW | ISOMETRIC / NTS',x+12,y+27,10,true,gold);text('Property of Spectra Pack Machines | spectrapackmachines.com',x+12,y+10,9);
  text('Schematic component positions. Fabrication, thermal/electrical design, materials and tolerances require engineering approval.',45,40,9,false,gray);
}
function renderView(page:PDFPage,view:MachineView,scale:number,ox:number,oy:number,font:PDFFont,bold:PDFFont){
  const x=(n:number)=>ox+n*scale,y=(n:number)=>oy-n*scale;
  const line=(a:number,b:number,c:number,d:number,color=green,width=.8)=>page.drawLine({start:{x:a,y:b},end:{x:c,y:d},color,thickness:width});
  for(const shape of view.shapes){const color=shape.layer==='seal'?gold:shape.layer==='pack'?blue:shape.layer==='belt'?gray:green;
    if(shape.kind==='rect')page.drawRectangle({x:x(shape.x),y:y(shape.y+shape.height),width:shape.width*scale,height:shape.height*scale,borderColor:color,borderWidth:shape.layer==='seal'?1.4:.8});
    else line(x(shape.x1),y(shape.y1),x(shape.x2),y(shape.y2),color,shape.layer==='seal'?1.5:.8);
  }
  for(const d of view.dimensions){
    const label=ascii(d.label),size=9;
    if(d.axis==='x'){
      const yy=y(d.edge)+(d.edge===0?28:-29),x1=x(d.from),x2=x(d.to);
      line(x1,y(d.edge),x1,yy+(d.edge===0?6:-6),gray,.45);line(x2,y(d.edge),x2,yy+(d.edge===0?6:-6),gray,.45);line(x1,yy,x2,yy,gray,.55);
      line(x1,yy,x1+5,yy+2,gray);line(x1,yy,x1+5,yy-2,gray);line(x2,yy,x2-5,yy+2,gray);line(x2,yy,x2-5,yy-2,gray);
      page.drawText(label,{x:(x1+x2-font.widthOfTextAtSize(label,size))/2,y:yy+6,size,font,color:green});
    }else{
      const xx=x(d.edge)+(d.edge===0?-31:31),y1=y(d.from),y2=y(d.to);
      line(x(d.edge),y1,xx+(d.edge===0?-6:6),y1,gray,.45);line(x(d.edge),y2,xx+(d.edge===0?-6:6),y2,gray,.45);line(xx,y1,xx,y2,gray,.55);
      line(xx,y1,xx-2,y1-5,gray);line(xx,y1,xx+2,y1-5,gray);line(xx,y2,xx-2,y2+5,gray);line(xx,y2,xx+2,y2+5,gray);
      page.drawText(label,{x:xx+10,y:(y1+y2-font.widthOfTextAtSize(label,size))/2,size,font:label.length<25?bold:font,color:green,rotate:degrees(90)});
    }
  }
}
