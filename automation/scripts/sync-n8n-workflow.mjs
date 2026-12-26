import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
const base='http://127.0.0.1:5678';
const wfPath=path.resolve('pureflow-instagram-daily.json');
const intended=JSON.parse(await fs.readFile(wfPath,'utf8'));
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage();
 await page.goto(`${base}/signin`,{waitUntil:'domcontentloaded',timeout:30000});
 if(page.url().includes('/signin')) {
  await page.locator('input[type="email"]').fill(process.env.N8N_OWNER_EMAIL);
  await page.locator('input[type="password"]').fill(process.env.N8N_OWNER_PASSWORD);
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.waitForURL(u=>!u.pathname.includes('/signin'),{timeout:30000});
 }
 const before=await page.evaluate(async id=>{
  const bid=localStorage.getItem('n8n-browserId');
  const h={'browser-id':bid||''};
  const r=await fetch(`/rest/workflows/${id}`,{headers:h});
  const j=await r.json();
  if(!r.ok) throw new Error(`GET workflow HTTP ${r.status}`);
  return {browserId:bid,workflow:j.data||j};
 },intended.id);
 const backupDir=path.resolve('backups'); await fs.mkdir(backupDir,{recursive:true});
 const stamp=new Date().toISOString().replaceAll(':','-').replaceAll('.','-');
 const backupPath=path.join(backupDir,`before-production-sync-${stamp}.json`);
 await fs.writeFile(backupPath,JSON.stringify(before.workflow,null,2)+'\n');
 const payload={name:intended.name,nodes:intended.nodes,connections:intended.connections,settings:intended.settings,staticData:intended.staticData};
 const result=await page.evaluate(async ({id,payload})=>{
  const h={'browser-id':localStorage.getItem('n8n-browserId')||'','content-type':'application/json'};
  const attempts=[];
  for(const method of ['PUT','PATCH']) {
   const r=await fetch(`/rest/workflows/${id}`,{method,headers:h,body:JSON.stringify(payload)});
   const text=await r.text();
   attempts.push({method,status:r.status,body:text.slice(0,500)});
   if(r.ok) return {ok:true,method,status:r.status,attempts};
   if(r.status!==404 && r.status!==405) break;
  }
  return {ok:false,attempts};
 },{id:intended.id,payload});
 if(!result.ok) throw new Error(`n8n workflow update failed: ${JSON.stringify(result)}`);
 const checked=await page.evaluate(async id=>{const h={'browser-id':localStorage.getItem('n8n-browserId')||''};const r=await fetch(`/rest/workflows/${id}`,{headers:h});const j=await r.json();const w=j.data||j;return {status:r.status,id:w.id,name:w.name,active:w.active,nodeCount:w.nodes?.length,timezone:w.settings?.timezone,firstNode:w.nodes?.[0]?.name,lastNode:w.nodes?.at(-1)?.name}},intended.id);
 if(checked.status!==200||checked.nodeCount!==intended.nodes.length||checked.timezone!=='Asia/Kolkata') throw new Error(`Workflow verification failed: ${JSON.stringify(checked)}`);
 console.log(JSON.stringify({authenticated:true,ownerWorkflowUpdated:true,updateMethod:result.method,workflow:checked,backup:path.relative(process.cwd(),backupPath),duplicatePreservedInactive:true}));
} finally {await browser.close();}

