// Submit only public pages changed in this release. Search-engine acceptance is not indexing or ranking.
const fs=require('node:fs');
const origin='https://spectrapackmachines.com';
(async()=>{
  const verify=await fetch(origin+'/indexnow-key.txt',{signal:AbortSignal.timeout(20000)});
  const key=(await verify.text()).trim();if(!verify.ok||!/^[a-f0-9]{32}$/.test(key))throw Error('Deploy and verify the public host-verification file first.');
  const response=await fetch(origin+'/api/products',{signal:AbortSignal.timeout(20000)});const products=await response.json();
  const items=Array.isArray(products)?products:products.products;if(!Array.isArray(items))throw Error('Product inventory unavailable.');
  const slugs=items.map(p=>p.slug).filter(s=>typeof s==='string'&&/^[a-z0-9-]+$/.test(s)&&/(?:web-sealer|l-sealer)/.test(s));
  const paths=['/','/about','/contact','/services/manufacturing',...slugs.map(s=>'/products/'+s)],urls=[];
  for(const path of paths){const r=await fetch(origin+path,{signal:AbortSignal.timeout(20000)});if(r.status!==200)throw Error('Public page unavailable: '+path);urls.push(origin+path);}
  const sent=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host:'spectrapackmachines.com',key,keyLocation:origin+'/indexnow-key.txt',urlList:urls}),signal:AbortSignal.timeout(25000)});
  const out={submittedAt:new Date().toISOString(),endpoint:'https://api.indexnow.org/indexnow',status:sent.status,urlCount:urls.length,urls,result:sent.status===200?'Accepted by endpoint; indexing/ranking not guaranteed':sent.status===202?'Received; key verification pending':'Not accepted; see response',response:(await sent.text()).slice(0,500)};
  fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/search-engine-submission-2026-12-15.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out));if(![200,202].includes(sent.status))process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1;});
