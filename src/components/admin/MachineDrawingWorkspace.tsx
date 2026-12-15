'use client';
import { useMemo,useState } from 'react';
import { useSession } from 'next-auth/react';
import { MACHINE_DRAWING_EXAMPLES,MACHINE_DRAWING_FIELDS,machineDrawingSvg,validateMachineDrawing,type MachineDrawingSpec,type MachineFamily } from '@/lib/machine-drawing';
import { machineIsometricSvg } from '@/lib/machine-isometric';
import styles from './MachineDrawingWorkspace.module.css';
export default function MachineDrawingWorkspace(){
  const {data:session}=useSession();
  const [spec,setSpec]=useState<MachineDrawingSpec>({...MACHINE_DRAWING_EXAMPLES['web-sealer']}),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[view,setView]=useState(-1),[unit,setUnit]=useState<'mm'|'in'|'ft'>('mm');
  const factor=unit==='in'?25.4:unit==='ft'?304.8:1;
  const validation=useMemo(()=>{try{return {spec:validateMachineDrawing(spec),error:''};}catch(e){return {spec:null,error:e instanceof Error?e.message:'Check dimensions.'};}},[spec]);
  const svg=useMemo(()=>validation.spec?(view===-1?machineIsometricSvg(validation.spec):machineDrawingSvg(validation.spec,view)):'',[validation.spec,view]);
  const update=(next:Partial<MachineDrawingSpec>)=>{setSpec(current=>({...current,...next}));setConfirmed(false);setMessage('');};
  async function download(){setBusy(true);setMessage('');try{
    const response=await fetch('/api/crm/machine-drawings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...spec,dimensionsConfirmed:confirmed})});
    if(!response.ok){const data=await response.json();throw new Error(data.error||'PDF export failed.');}
    const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`SPM-${spec.family}-${spec.project.replace(/[^a-z0-9-]/gi,'-')}-Rev-${spec.revision}.pdf`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60_000);setMessage('Branded four-sheet PDF downloaded, including the isometric machine drawing. Review all dimensions with engineering before fabrication.');
  }catch(e){setMessage(e instanceof Error?e.message:'PDF export failed.');}finally{setBusy(false);}}
  const savePreset=()=>{try{localStorage.setItem(`spm-machine-drawing:${session?.user?.id}`,JSON.stringify(spec));setMessage('Dimensions saved on this browser for your account.');}catch{setMessage('Browser storage is unavailable. Export the PDF to keep a copy.');}};
  const loadPreset=()=>{try{const saved=JSON.parse(localStorage.getItem(`spm-machine-drawing:${session?.user?.id}`)||'null');setSpec(validateMachineDrawing(saved||{}));setConfirmed(false);setMessage('Saved dimensions loaded. Review before export.');}catch{setMessage('No valid saved dimensions on this browser.');}};
  return <main className={styles.workspace}>
    <header><span>ADMIN / DEVELOPER WORKSPACE</span><h1>Machine drawing, with your dimensions.</h1><p>Branded A3 PDF: isometric machine drawing with component callouts, top view, side elevation, front elevations, dimensions and title block. Only web sealers with shrink tunnel and L-sealers with shrink tunnel.</p></header>
    <div className={styles.notice}>This creates a dimension-based general arrangement for review. It does not calculate fabrication, guards, film routing, heater power, drive sizing or tolerances. Use your approved machine dimensions; example values are not production specifications.</div>
    <div className={styles.layout}><section className={styles.form}>
      <label>Machine family<select value={spec.family} onChange={e=>{setSpec({...MACHINE_DRAWING_EXAMPLES[e.target.value as MachineFamily]});setConfirmed(false);setMessage('Example dimensions loaded. Replace with approved dimensions.');}}><option value="web-sealer">Web sealer + shrink tunnel</option><option value="l-sealer">L-sealer + shrink tunnel</option></select></label>
      <div className={styles.fields}><label>Project / drawing title<input maxLength={64} value={spec.project} onChange={e=>update({project:e.target.value})}/></label><label>Revision<input maxLength={12} value={spec.revision} onChange={e=>update({revision:e.target.value})}/></label></div>
      <div className={styles.fields}>{([['drawingNo','Drawing number'],['customer','Customer / project company'],['drawnBy','Drawn by'],['checkedBy','Checked by (name only)']] as const).map(([key,label])=><label key={key}>{label}<input maxLength={key==='customer'?64:key==='drawingNo'?32:24} value={spec[key]||''} onChange={e=>update({[key]:e.target.value})}/></label>)}</div>
      <label>Enter dimensions in<select value={unit} onChange={e=>setUnit(e.target.value as typeof unit)}><option value="mm">Millimetres (mm)</option><option value="in">Inches</option><option value="ft">Feet</option></select></label><small>PDF dimensions are converted to mm. Changing this unit changes display only.</small>
      {[['Pack and conveyor',0,5],['Sealing module',5,12],['Shrink tunnel and outfeed',12,19]].map(([title,start,end])=><fieldset key={title}><legend>{title}</legend><div className={styles.fields}>{MACHINE_DRAWING_FIELDS.slice(Number(start),Number(end)).map(([key,label,min,max])=><label key={key}>{label} ({unit})<input type="number" min={min/factor} max={max/factor} step={unit==='mm'?'0.1':'0.001'} value={Number.isFinite(spec[key])?Number((spec[key]/factor).toFixed(unit==='mm'?1:3)):''} onChange={e=>update({[key]:e.target.value===''?NaN:Math.round(Number(e.target.value)*factor*10)/10})}/></label>)}</div></fieldset>)}
      {validation.error&&<p role="alert" className={styles.error}>{validation.error}</p>}
      <label className={styles.confirm}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I have reviewed these dimensions. Export as a layout for engineering review.</label>
      <div className={styles.actions}><button disabled={busy||!confirmed||!validation.spec} onClick={()=>void download()}>{busy?'Building PDF...':'Download branded PDF'}</button><button onClick={savePreset} disabled={!validation.spec}>Save dimensions</button><button onClick={loadPreset}>Load saved</button></div>
      {message&&<p role="status">{message}</p>}
    </section><section className={styles.preview}><div className={styles.actions}>{['Isometric machine','Top view','Side view','Front views'].map((label,i)=><button key={label} aria-pressed={view===i-1} onClick={()=>setView(i-1)}>{label}</button>)}</div>{svg?<div className={styles.canvas} dangerouslySetInnerHTML={{__html:svg}}/>:<p>Correct the highlighted dimensions to see the layout.</p>}<p>The exported PDF includes component leaders, dimension arrows, the Spectra Pack logo and all four sheets. Save dimensions stores one preset on this browser; it does not share a design with staff.</p></section></div>
  </main>;
}
