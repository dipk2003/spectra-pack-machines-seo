import type {MachineDrawingSpec} from './machine-drawing';
export type Point3=[number,number,number];
export type Point2=[number,number];
export type IsoFace={points:Point3[];shade:number;overlay:boolean};
export type IsoDimension={from:Point3;to:Point3;label:string};
export const projectIso=([x,y,z]:Point3):Point2=>[-(x-y)*Math.cos(Math.PI/6),(x+y)*.5-z];
export function machineIsometric(spec:MachineDrawingSpec){
  const s=spec,faces:IsoFace[]=[],total=s.infeedLength+s.sealerLength+s.transferLength+s.tunnelLength+s.outfeedLength;
  const width=Math.max(s.sealerWidth,s.tunnelWidth),height=Math.max(s.sealerHeight,s.tunnelHeight),sx=s.infeedLength,tx=sx+s.sealerLength+s.transferLength;
  const sy=(width-s.sealerWidth)/2,ty=(width-s.tunnelWidth)/2,by=(width-s.beltWidth)/2;
  let topMounted=false;
  const face=(points:Point3[],shade=1)=>faces.push({points,shade,overlay:topMounted});
  const box=(x:number,y:number,z:number,l:number,w:number,h:number,shade=1)=>{
    if(l<=0||w<=0||h<=0)return;
    face([[x,y,z+h],[x+l,y,z+h],[x+l,y+w,z+h],[x,y+w,z+h]],shade);
    face([[x+l,y,z],[x+l,y+w,z],[x+l,y+w,z+h],[x+l,y,z+h]],shade-.035);
    face([[x,y+w,z],[x+l,y+w,z],[x+l,y+w,z+h],[x,y+w,z+h]],shade-.015);
  };
  const cylinder=(x:number,y:number,z:number,r:number,length:number,axis:'y'|'z',n=16)=>{
    const point=(i:number,offset:number):Point3=>axis==='z'?[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n),z+offset]:[x+r*Math.cos(i*2*Math.PI/n),y+offset,z+r*Math.sin(i*2*Math.PI/n)];
    for(let i=0;i<n;i++)face([point(i,0),point(i+1,0),point(i+1,length),point(i,length)],.99);
    face(Array.from({length:n},(_,i)=>point(i,length)),1);
    if(axis==='y')face(Array.from({length:n},(_,i)=>point(i,0)),1);
  };
  // Conveyor deck and side rails. Roller spacing is illustrative; no fabrication pitch is specified.
  box(0,by-35,s.conveyorHeight-110,total,s.beltWidth+70,80,.99);
  box(0,by,s.conveyorHeight-30,total,s.beltWidth,30,.98);
  for(let x=40;x<total;x+=Math.max(100,total/65))box(x,by,s.conveyorHeight,9,s.beltWidth,6,1);
  const leg=(x:number,y:number)=>{box(x,y,90,50,50,s.conveyorHeight-200);cylinder(x+25,y+5,45,45,40,'y');};
  for(const x of [sx+90,sx+s.sealerLength-140])for(const y of [sy+30,sy+s.sealerWidth-80])leg(x,y);
  box(sx+70,sy,s.conveyorHeight-150,s.sealerLength-140,50,90);box(sx+70,sy+s.sealerWidth-50,s.conveyorHeight-150,s.sealerLength-140,50,90);
  if(s.family==='web-sealer'){
    const hx=sx+s.sealerLength*.68;
    for(const y of [sy+20,sy+s.sealerWidth-80])box(hx,y,s.conveyorHeight,60,60,s.sealerHeight-s.conveyorHeight-80);
    box(hx-20,sy,s.sealerHeight-80,100,s.sealerWidth,80);
    box(hx-20,sy+60,s.conveyorHeight+s.packHeight+30,100,s.sealerWidth-120,45);
    cylinder(sx+s.sealerLength*.33,sy+100,s.sealerHeight-180,90,s.sealerWidth-200,'y');
  }else{
    const lx=sx+(s.sealerLength-s.sealLength)/2,ly=sy+(s.sealerWidth-s.sealWidth)/2,z=s.conveyorHeight+s.packHeight+65;
    box(lx,ly,z,s.sealLength,32,32);box(lx+s.sealLength-32,ly,z,32,s.sealWidth,32);
    box(lx,ly, s.conveyorHeight,35,35,s.packHeight+65);box(lx+s.sealLength-35,ly+s.sealWidth-35,s.conveyorHeight,35,35,s.packHeight+65);
  }
  // Tunnel module: separately entered heated chamber and outside module length.
  const bodyLength=s.chamberLength+100,bodyX=tx+(s.tunnelLength-bodyLength)/2,bodyTop=s.tunnelHeight-220;
  box(bodyX,ty,s.conveyorHeight-100,bodyLength,s.tunnelWidth,bodyTop-s.conveyorHeight+100);
  for(const x of [bodyX+80,bodyX+bodyLength-130])for(const y of [ty+30,ty+s.tunnelWidth-80])leg(x,y);
  // Open end of tunnel, drawn as jambs and lintel in front of its module face.
  const openingX=bodyX+bodyLength+.5,openingY=ty+(s.tunnelWidth-s.openingWidth)/2;
  const opening:Point3[]=[[openingX,openingY,s.conveyorHeight],[openingX,openingY+s.openingWidth,s.conveyorHeight],[openingX,openingY+s.openingWidth,s.conveyorHeight+s.openingHeight],[openingX,openingY,s.conveyorHeight+s.openingHeight]];
  // Roof blowers and panel are schematic component positions inside the entered overall height.
  topMounted=true;
  for(const x of [bodyX+bodyLength*.28,bodyX+bodyLength*.74]){
    const r=Math.min(75,s.tunnelWidth/9,bodyLength/10);box(x-r-15,ty+s.tunnelWidth*.45-r-15,bodyTop,2*r+30,2*r+30,18);
    cylinder(x,ty+s.tunnelWidth*.45,bodyTop+18,r,180,'z');cylinder(x,ty+s.tunnelWidth*.45,bodyTop+198,r+7,12,'z');
  }
  const panelX=bodyX+bodyLength*.35,panelY=ty+s.tunnelWidth-185;
  box(panelX,panelY,bodyTop,Math.min(340,bodyLength*.3),160,150);
  for(let n=0;n<4;n++)box(panelX+30+n*55,panelY+161,bodyTop+70,22,1,32,.96);
  topMounted=false;
  // Customer pack and sealer control panel.
  box(sx+(s.sealerLength-s.packLength)/2,(width-s.packWidth)/2,s.conveyorHeight+8,s.packLength,s.packWidth,s.packHeight,.99);
  box(sx+80,sy+s.sealerWidth-90,s.conveyorHeight+50,200,70,140);
  const depth=(f:IsoFace)=>f.points.reduce((n,p)=>n+p[0]+p[1]+p[2],0)/f.points.length;
  faces.sort((a,b)=>Number(a.overlay)-Number(b.overlay)||depth(a)-depth(b));
  const dimensions:IsoDimension[]=[
    {from:[0,width+440,0],to:[total,width+440,0],label:`TOTAL LENGTH ${total} mm`},
    {from:[total+220,0,0],to:[total+220,width,0],label:`WIDTH ${width} mm`},
    {from:[0,width+180,0],to:[0,width+180,height],label:`HEIGHT ${height} mm`},
    {from:[total+180,0,0],to:[total+180,0,s.conveyorHeight],label:`WORKING HEIGHT ${s.conveyorHeight} mm`},
  ];
  const labels=[
    {text:'BLOWER MOTORS',target:[bodyX+bodyLength*.74,ty+s.tunnelWidth*.45,s.tunnelHeight] as Point3},
    {text:'CONTROL PANEL',target:[panelX+100,panelY+100,bodyTop+120] as Point3},
    {text:`HEATING CHAMBER ${s.chamberLength} mm`,target:[bodyX+bodyLength*.5,ty+s.tunnelWidth,bodyTop-100] as Point3},
    {text:`${s.family==='l-sealer'?'L-SEAL':'CROSS-SEAL'} AREA ${s.sealLength} x ${s.sealWidth} mm`,target:[sx+s.sealerLength*.6,width/2,s.conveyorHeight+s.packHeight+65] as Point3},
    {text:`WINDOW ${s.openingWidth} x ${s.openingHeight} mm`,target:[openingX,openingY+s.openingWidth*.5,s.conveyorHeight+s.openingHeight*.7] as Point3},
    {text:'OUTFEED CONVEYOR',target:[total-60,width/2,s.conveyorHeight] as Point3},
  ];
  const all=[...faces.flatMap(f=>f.points),...dimensions.flatMap(d=>[d.from,d.to])].map(projectIso);
  const bounds={minX:Math.min(...all.map(p=>p[0])),maxX:Math.max(...all.map(p=>p[0])),minY:Math.min(...all.map(p=>p[1])),maxY:Math.max(...all.map(p=>p[1]))};
  return {faces,opening,dimensions,labels,bounds,total,width,height};
}
const escapeXml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
export function machineIsometricSvg(s:MachineDrawingSpec){
  const scene=machineIsometric(s),b=scene.bounds,scale=Math.min(880/(b.maxX-b.minX),375/(b.maxY-b.minY));
  const point=(p:Point3)=>{const [u,v]=projectIso(p);return [110+(u-b.minX)*scale,80+(v-b.minY)*scale];};
  const polygons=scene.faces.map(face=>`<polygon points="${face.points.map(p=>point(p).join(',')).join(' ')}" fill="rgb(${[face.shade,face.shade,face.shade].map(n=>Math.round(n*255)).join(',')})" stroke="#173c2e" stroke-width=".8"/>`).join('');
  const opening=`<polygon points="${scene.opening.map(p=>point(p).join(',')).join(' ')}" fill="white" stroke="#173c2e" stroke-width="1"/>`;
  const dims=scene.dimensions.map(d=>{const a=point(d.from),z=point(d.to);return `<line x1="${a[0]}" y1="${a[1]}" x2="${z[0]}" y2="${z[1]}" stroke="#64726b" stroke-width=".7"/><text x="${(a[0]+z[0])/2}" y="${(a[1]+z[1])/2-7}" font-family="Arial" font-size="10">${escapeXml(d.label)}</text>`;}).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 540" role="img" aria-label="Dimensioned isometric machine layout"><rect width="1100" height="540" fill="white"/><text x="28" y="30" font-family="Arial" font-size="18" fill="#064633">SPECTRA PACK MACHINES</text><text x="28" y="54" font-family="Arial" font-size="13">${escapeXml(s.project)} | ISOMETRIC MACHINE ARRANGEMENT | mm</text>${polygons}${opening}${dims}<text x="28" y="510" font-family="Arial" font-size="12">${s.family==='web-sealer'?'WEB SEALER':'L-SEALER'} WITH SHRINK TUNNEL | Chamber ${s.chamberLength} mm | Sealing area ${s.sealLength} x ${s.sealWidth} mm</text><text x="28" y="532" font-family="Arial" font-size="11" fill="#8a5715">Component positions are schematic. Dimensioned general arrangement for engineering review.</text></svg>`;
}
