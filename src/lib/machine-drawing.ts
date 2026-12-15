export type MachineFamily = 'web-sealer' | 'l-sealer';
export const MACHINE_DRAWING_FIELDS = [
  ['packLength','Pack length',1,3000],['packWidth','Pack width',1,2500],['packHeight','Pack height',1,2000],
  ['beltWidth','Conveyor belt width',100,3000],['conveyorHeight','Conveyor working height',400,1500],
  ['infeedLength','Infeed length',0,5000],['sealerLength','Sealer module length',500,6000],['sealerWidth','Sealer module width',400,4000],['sealerHeight','Sealer overall height',700,4000],
  ['sealLength','Usable sealing area length',100,4000],['sealWidth','Usable sealing area width',100,3000],['transferLength','Transfer gap / conveyor length',0,3000],
  ['tunnelLength','Tunnel module length',500,6000],['chamberLength','Heating chamber length',200,5500],['tunnelWidth','Tunnel outside width',400,4000],['tunnelHeight','Tunnel overall height',700,4000],
  ['openingWidth','Tunnel opening width',100,3000],['openingHeight','Tunnel opening height',100,2000],['outfeedLength','Outfeed length',0,5000],
] as const;
export type DimensionName = (typeof MACHINE_DRAWING_FIELDS)[number][0];
export type MachineDrawingSpec = Record<DimensionName,number> & {family:MachineFamily;project:string;revision:string;drawingNo?:string;customer?:string;drawnBy?:string;checkedBy?:string};
export const MACHINE_DRAWING_EXAMPLES:Record<MachineFamily,MachineDrawingSpec>={
  'web-sealer':{family:'web-sealer',project:'Web sealer layout',revision:'A',packLength:600,packWidth:400,packHeight:300,beltWidth:500,conveyorHeight:800,infeedLength:600,sealerLength:2000,sealerWidth:1000,sealerHeight:1600,sealLength:900,sealWidth:650,transferLength:250,tunnelLength:2000,chamberLength:1500,tunnelWidth:1000,tunnelHeight:1600,openingWidth:650,openingHeight:450,outfeedLength:500},
  'l-sealer':{family:'l-sealer',project:'L sealer layout',revision:'A',packLength:400,packWidth:300,packHeight:220,beltWidth:450,conveyorHeight:800,infeedLength:300,sealerLength:1600,sealerWidth:950,sealerHeight:1500,sealLength:650,sealWidth:500,transferLength:200,tunnelLength:1400,chamberLength:1000,tunnelWidth:850,tunnelHeight:1500,openingWidth:550,openingHeight:400,outfeedLength:400},
};
export function validateMachineDrawing(input:Record<string,unknown>):MachineDrawingSpec {
  if(input.family!=='web-sealer'&&input.family!=='l-sealer')throw new Error('Choose web sealer or L-sealer.');
  const clean={family:input.family,project:String(input.project||'').trim(),revision:String(input.revision||'A').trim()} as MachineDrawingSpec;
  if(!/^[\x20-\x7e]{1,64}$/.test(clean.project))throw new Error('Project name must be 1-64 English letters, numbers or punctuation.');
  if(!/^[A-Za-z0-9.-]{1,12}$/.test(clean.revision))throw new Error('Revision must use 1-12 English letters, numbers, dots or hyphens.');
  for(const [key,max] of [['drawingNo',32],['customer',64],['drawnBy',24],['checkedBy',24]] as const){const value=String(input[key]||'').trim();if(value.length>max||/[^\x20-\x7e]/.test(value))throw new Error(`${key}: use English text, up to ${max} characters.`);clean[key]=value;}
  for(const [key,label,min,max] of MACHINE_DRAWING_FIELDS){
    const raw=input[key];if(typeof raw!=='number'||!Number.isFinite(raw)||raw<min||raw>max||Math.round(raw*10)!==raw*10)throw new Error(`${label}: enter ${min}-${max} mm, with at most one decimal place.`);clean[key]=raw;
  }
  const required:[boolean,string][]=[
    [clean.beltWidth>=clean.packWidth+40,'Belt width needs at least 40 mm more than pack width.'],
    [clean.openingWidth>=clean.beltWidth+40,'Tunnel opening must be wider than the belt by at least 40 mm.'],
    [clean.openingHeight>=clean.packHeight+40,'Tunnel opening needs at least 40 mm above the pack height.'],
    [clean.tunnelWidth>=clean.openingWidth+100,'Tunnel outside width must exceed opening width by at least 100 mm.'],
    [clean.tunnelHeight>=clean.conveyorHeight+clean.openingHeight+300,'Tunnel overall height must include working height, opening and at least 300 mm for the roof/blower envelope.'],
    [clean.chamberLength<=clean.tunnelLength-100,'Heating chamber length must fit inside the tunnel module with at least 100 mm remaining.'],
    [clean.sealLength>=clean.packLength+80&&clean.sealWidth>=clean.packWidth+80,'Sealing area must exceed pack length and width by at least 80 mm.'],
    [clean.sealerLength>=clean.sealLength+200&&clean.sealerWidth>=clean.sealWidth+200,'Sealer outside dimensions must include at least 200 mm beyond the sealing area.'],
    [clean.sealerHeight>=clean.conveyorHeight+clean.packHeight+100,'Sealer height must include working height, pack and at least 100 mm above it.'],
  ];for(const [valid,message] of required)if(!valid)throw new Error(message);
  return clean;
}
export type DrawingLine={kind:'line';x1:number;y1:number;x2:number;y2:number;layer?:'frame'|'belt'|'seal'|'pack'};
export type DrawingRect={kind:'rect';x:number;y:number;width:number;height:number;layer?:DrawingLine['layer']};
export type DrawingDimension={axis:'x'|'y';from:number;to:number;edge:number;label:string};
export type MachineView={name:string;width:number;height:number;shapes:(DrawingLine|DrawingRect)[];dimensions:DrawingDimension[]};
export function machineDrawingViews(s:MachineDrawingSpec):MachineView[]{
  const total=s.infeedLength+s.sealerLength+s.transferLength+s.tunnelLength+s.outfeedLength;
  const wide=Math.max(s.sealerWidth,s.tunnelWidth),high=Math.max(s.sealerHeight,s.tunnelHeight),sealX=s.infeedLength,tunnelX=sealX+s.sealerLength+s.transferLength;
  const rect=(x:number,y:number,width:number,height:number,layer:DrawingLine['layer']='frame'):DrawingRect=>({kind:'rect',x,y,width,height,layer});
  const line=(x1:number,y1:number,x2:number,y2:number,layer:DrawingLine['layer']='frame'):DrawingLine=>({kind:'line',x1,y1,x2,y2,layer});
  const num=(n:number)=>`${Number(n.toFixed(1))} mm`;
  const plan:MachineView={name:'TOP VIEW / GENERAL ARRANGEMENT',width:total,height:wide,shapes:[rect(0,(wide-s.beltWidth)/2,total,s.beltWidth,'belt'),rect(sealX,(wide-s.sealerWidth)/2,s.sealerLength,s.sealerWidth),rect(tunnelX,(wide-s.tunnelWidth)/2,s.tunnelLength,s.tunnelWidth),rect(sealX+(s.sealerLength-s.sealLength)/2,(wide-s.sealWidth)/2,s.sealLength,s.sealWidth,'seal'),rect(sealX+(s.sealerLength-s.packLength)/2,(wide-s.packWidth)/2,s.packLength,s.packWidth,'pack')],dimensions:[{axis:'x',from:0,to:total,edge:wide,label:`Overall ${num(total)}`},{axis:'x',from:tunnelX,to:tunnelX+s.tunnelLength,edge:0,label:`Tunnel ${num(s.tunnelLength)}`},{axis:'y',from:0,to:wide,edge:total,label:`Max width ${num(wide)}`}]};
  if(s.family==='web-sealer')plan.shapes.push(line(sealX+s.sealerLength*.68,(wide-s.sealerWidth)/2,sealX+s.sealerLength*.68,(wide+s.sealerWidth)/2,'seal'));
  else{const x=sealX+(s.sealerLength-s.sealLength)/2,y=(wide-s.sealWidth)/2;plan.shapes.push(line(x,y,x+s.sealLength,y,'seal'),line(x+s.sealLength,y,x+s.sealLength,y+s.sealWidth,'seal'));}
  const side:MachineView={name:'SIDE ELEVATION',width:total,height:high,shapes:[rect(sealX,high-s.sealerHeight,s.sealerLength,s.sealerHeight),rect(tunnelX,high-s.tunnelHeight,s.tunnelLength,s.tunnelHeight),line(0,high-s.conveyorHeight,total,high-s.conveyorHeight,'belt'),line(0,high,total,high),rect(sealX+(s.sealerLength-s.packLength)/2,high-s.conveyorHeight-s.packHeight,s.packLength,s.packHeight,'pack')],dimensions:[{axis:'x',from:0,to:total,edge:high,label:`Overall ${num(total)}`},{axis:'y',from:0,to:high,edge:total,label:`Overall height ${num(high)}`},{axis:'y',from:high-s.conveyorHeight,to:high,edge:0,label:`Working height ${num(s.conveyorHeight)}`}]};
  const gap=400,tx=s.sealerWidth+gap;
  const front:MachineView={name:'FRONT ELEVATIONS / SEALER AND TUNNEL',width:tx+s.tunnelWidth,height:high,shapes:[rect(0,high-s.sealerHeight,s.sealerWidth,s.sealerHeight),line(0,high-s.conveyorHeight,s.sealerWidth,high-s.conveyorHeight,'belt'),rect(tx,high-s.tunnelHeight,s.tunnelWidth,s.tunnelHeight),rect(tx+(s.tunnelWidth-s.openingWidth)/2,high-s.conveyorHeight-s.openingHeight,s.openingWidth,s.openingHeight,'seal'),line(tx,high-s.conveyorHeight,tx+s.tunnelWidth,high-s.conveyorHeight,'belt')],dimensions:[{axis:'x',from:0,to:s.sealerWidth,edge:high,label:`Sealer ${num(s.sealerWidth)}`},{axis:'x',from:tx,to:tx+s.tunnelWidth,edge:high,label:`Tunnel ${num(s.tunnelWidth)}`},{axis:'x',from:tx+(s.tunnelWidth-s.openingWidth)/2,to:tx+(s.tunnelWidth+s.openingWidth)/2,edge:0,label:`Opening ${num(s.openingWidth)}`},{axis:'y',from:high-s.conveyorHeight-s.openingHeight,to:high-s.conveyorHeight,edge:tx+s.tunnelWidth,label:`Opening ${num(s.openingHeight)}`}]};
  return [plan,side,front];
}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
export function machineDrawingSvg(s:MachineDrawingSpec,index=0){
  const view=machineDrawingViews(s)[index]||machineDrawingViews(s)[0],w=1100,h=480,scale=Math.min(890/view.width,270/view.height),ox=85+(890-view.width*scale)/2,oy=90;
  const color=(layer?:DrawingLine['layer'])=>layer==='seal'?'#b08020':layer==='pack'?'#3979a8':layer==='belt'?'#6c9b82':'#153e30';
  const shapes=view.shapes.map(shape=>shape.kind==='rect'?`<rect x="${ox+shape.x*scale}" y="${oy+shape.y*scale}" width="${shape.width*scale}" height="${shape.height*scale}" fill="none" stroke="${color(shape.layer)}" stroke-width="${shape.layer==='seal'?2:1.2}" ${shape.layer==='pack'?'stroke-dasharray="5 4"':''}/>`:`<line x1="${ox+shape.x1*scale}" y1="${oy+shape.y1*scale}" x2="${ox+shape.x2*scale}" y2="${oy+shape.y2*scale}" stroke="${color(shape.layer)}" stroke-width="1.5"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(view.name)}"><rect width="1100" height="480" fill="#fff"/><text x="30" y="32" font-family="Arial" font-size="18" fill="#064633">SPECTRA PACK MACHINES</text><text x="30" y="56" font-family="Arial" font-size="13">${esc(s.project)} | ${esc(view.name)} | All dimensions mm</text>${shapes}<text x="30" y="414" font-family="Arial" font-size="14">Overall length: ${view.width} mm (view extent) | Sealer: ${s.sealerLength} x ${s.sealerWidth} x ${s.sealerHeight} mm</text><text x="30" y="440" font-family="Arial" font-size="13">Tunnel: ${s.tunnelLength} x ${s.tunnelWidth} x ${s.tunnelHeight} mm | Opening: ${s.openingWidth} x ${s.openingHeight} mm</text><text x="30" y="466" font-family="Arial" font-size="12" fill="#8a5715">DIMENSIONAL LAYOUT FOR REVIEW - detailed fabrication and engineering approval required</text></svg>`;
}
