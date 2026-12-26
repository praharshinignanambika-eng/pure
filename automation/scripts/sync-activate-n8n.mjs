import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
const base='http://127.0.0.1:5678';
const mainId='AJ9rMu5wskzJLnQI';
const errorId='Vf4tRvFsKlGdK3Nl';
const mainPath=path.resolve('pureflow-instagram-daily.json');
const errorPath=path.resolve('pureflow-instagram-error-handler.json');
const main=JSON.parse(await fs.readFile(mainPath,'utf8'));
const error=JSON.parse(await fs.readFile(errorPath,'utf8'));
main.settings={...(main.settings||{}),errorWorkflow:errorId,timezone:'Asia/Kolkata'};
main.active=false; error.active=false;
await fs.writeFile(mainPath,JSON.stringify(main,null,2)+'\n');
await fs.writeFile(errorPath,JSON.stringify(error,null,2)+'\n');
const builder=path.resolve('scripts/build-production-workflow.mjs');
let source=await fs.readFile(builder,'utf8');
source=source.replace("settings:{executionOrder:'v1',timezone:'Asia/Kolkata',saveDataErrorExecution",`settings:{executionOrder:'v1',timezone:'Asia/Kolkata',errorWorkflow:'${errorId}',saveDataErrorExecution`);
await fs.writeFile(builder,source);
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage();
 await page.goto(`${base}/signin`,{waitUntil:'domcontentloaded',timeout:30000});
 if(page.url().includes('/signin')){await page.locator('input[type="email"]').fill(process.env.N8N_OWNER_EMAIL);await page.locator('input[type="password"]').fill(process.env.N8N_OWNER_PASSWORD);await page.getByRole('button',{name:'Sign in'}).click();await page.waitForURL(u=>!u.pathname.includes('/signin'),{timeout:30000});}
 const api=async (method,url,payload)=>page.evaluate(async({method,url,payload})=>{const h={'browser-id':localStorage.getItem('n8n-browserId')||'','content-type':'application/json'};const r=await fetch(url,{method,headers:h,...(payload===undefined?{}:{body:JSON.stringify(payload)})});const text=await r.text();let data;try{data=JSON.parse(text)}catch{data=text};return {status:r.status,ok:r.ok,data}}, {method,url,payload});
 const h=await page.evaluate(()=>({'browser-id':localStorage.getItem('n8n-browserId')||''}));
 for(const [id,intended] of [[errorId,error],[mainId,main]]){
  const current=await api('GET',`/rest/workflows/${id}`);
  if(!current.ok)throw new Error(`Could not read workflow ${id}: ${current.status}`);
  const detail=current.data.data||current.data;
  const backupDir=path.resolve('backups');await fs.mkdir(backupDir,{recursive:true});
  await fs.writeFile(path.join(backupDir,`pre-sync-${id}-${Date.now()}.json`),JSON.stringify(detail,null,2)+'\n');
  const payload={name:intended.name,nodes:intended.nodes,connections:intended.connections,settings:intended.settings,staticData:intended.staticData};
  const updated=await api('PATCH',`/rest/workflows/${id}`,payload);
  if(!updated.ok)throw new Error(`Could not update workflow ${id}: HTTP ${updated.status} ${JSON.stringify(updated.data).slice(0,600)}`);
 }
 const duplicate=await api('GET','/rest/workflows/KO7sjBfvM2k89FKb');
 if(!duplicate.ok)throw new Error(`Could not verify duplicate workflow: ${duplicate.status}`);
 const duplicateValue=duplicate.data.data||duplicate.data;
 if(duplicateValue.active){const deactivated=await api('POST','/rest/workflows/KO7sjBfvM2k89FKb/deactivate',{});if(!deactivated.ok)throw new Error(`Could not deactivate duplicate: ${deactivated.status}`)}
 for(const id of [errorId,mainId]){
  const beforeActivation=await api('GET',`/rest/workflows/${id}`);
  if(!beforeActivation.ok)throw new Error(`Could not verify workflow ${id} before activation: HTTP ${beforeActivation.status}`);
  const current=beforeActivation.data.data||beforeActivation.data;
  if(current.active){
   const off=await api('POST',`/rest/workflows/${id}/deactivate`,{});
   if(!off.ok)throw new Error(`Could not deactivate workflow ${id}: HTTP ${off.status}`);
  }
  const latestResult=await api('GET',`/rest/workflows/${id}`);
  if(!latestResult.ok)throw new Error(`Could not read updated workflow ${id}: HTTP ${latestResult.status}`);
  const latest=latestResult.data.data||latestResult.data;
  if(typeof latest.versionId!=='string')throw new Error(`Workflow ${id} has no current versionId after update.`);
  const result=await api('POST',`/rest/workflows/${id}/activate`,{versionId:latest.versionId});
  if(!result.ok)throw new Error(`Activation failed for ${id}: HTTP ${result.status} ${JSON.stringify(result.data).slice(0,700)}`);
 }
 const statuses=[];
 for(const id of [errorId,mainId]){const result=await api('GET',`/rest/workflows/${id}`);const w=result.data.data||result.data;statuses.push({id:w.id,name:w.name,active:w.active,nodeCount:w.nodes?.length,timezone:w.settings?.timezone,errorWorkflow:w.settings?.errorWorkflow||null})}
 const finalDuplicate=duplicate.data.data||duplicate.data;
 const evidence={verifiedAt:new Date().toISOString(),ownerAuthenticated:true,activeWorkflows:statuses,duplicateWorkflow:{id:finalDuplicate.id,active:Boolean(finalDuplicate.active)},schedule:{dailyAt:'09:00',timezone:'Asia/Kolkata'},instagramCredentialsPresent:false,publicationExpected:false,nextAction:'Await official Meta/Instagram account publishing authorization; workflow can complete generation, upload and execution recording.'};
 if(!statuses.every(x=>x.active)||!statuses[1].errorWorkflow)throw new Error(`Final n8n activation state invalid: ${JSON.stringify(evidence)}`);
 await fs.mkdir(path.resolve('../docs/evidence'),{recursive:true});
 await fs.writeFile(path.resolve('../docs/evidence/n8n-workflows-activated.json'),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
} finally {await browser.close();}
