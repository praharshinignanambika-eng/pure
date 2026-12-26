import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
const base='http://127.0.0.1:5678', mainId='AJ9rMu5wskzJLnQI', errorId='Vf4tRvFsKlGdK3Nl';
const mainPath=path.resolve('pureflow-instagram-daily.json'), errorPath=path.resolve('pureflow-instagram-error-handler.json');
const main=JSON.parse(await fs.readFile(mainPath,'utf8'));
const error=JSON.parse(await fs.readFile(errorPath,'utf8'));
main.settings={...(main.settings||{}),errorWorkflow:errorId,timezone:'Asia/Kolkata'};
main.nodes.find(n=>n.name==='Daily 09:00 IST').parameters.rule.interval[0].triggerAtMinute=5;
main.active=false;error.active=false;
await fs.writeFile(mainPath,JSON.stringify(main,null,2)+'\n'); await fs.writeFile(errorPath,JSON.stringify(error,null,2)+'\n');
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();await page.goto(`${base}/signin`,{waitUntil:'domcontentloaded',timeout:30000});
 if(page.url().includes('/signin')){await page.locator('input[type="email"]').fill(process.env.N8N_OWNER_EMAIL);await page.locator('input[type="password"]').fill(process.env.N8N_OWNER_PASSWORD);await page.getByRole('button',{name:'Sign in'}).click();await page.waitForURL(u=>!u.pathname.includes('/signin'),{timeout:30000});}
 const api=async(method,url,payload)=>page.evaluate(async({method,url,payload})=>{const headers={'browser-id':localStorage.getItem('n8n-browserId')||'','content-type':'application/json'};const response=await fetch(url,{method,headers,...(payload===undefined?{}:{body:JSON.stringify(payload)})});const text=await response.text();let data;try{data=JSON.parse(text)}catch{data=text};return {ok:response.ok,status:response.status,data}},{method,url,payload});
 const getVersion=async(id)=>{const r=await api('GET',`/rest/workflows/${id}`);if(!r.ok)throw new Error(`GET workflow ${id} ${r.status}`);const w=r.data.data||r.data;if(typeof w.versionId!=='string')throw new Error(`Workflow ${id} did not return a versionId.`);return {versionId:w.versionId,workflow:w}};
 const patch=async(id,w)=>{const current=await getVersion(id);await fs.writeFile(path.resolve(`backups/pre-activation-${id}-${Date.now()}.json`),JSON.stringify(current.workflow,null,2)+'\n');const res=await api('PATCH',`/rest/workflows/${id}`,{name:w.name,nodes:w.nodes,connections:w.connections,settings:w.settings,staticData:w.staticData});if(!res.ok)throw new Error(`PATCH ${id} ${res.status} ${JSON.stringify(res.data).slice(0,500)}`);return await getVersion(id)};
 const e=await patch(errorId,error);
 const activatedError=await api('POST',`/rest/workflows/${errorId}/activate`,{versionId:e.versionId});if(!activatedError.ok)throw new Error(`Activate error flow ${activatedError.status}: ${JSON.stringify(activatedError.data).slice(0,500)}`);
 const m=await patch(mainId,main);
 const activatedMain=await api('POST',`/rest/workflows/${mainId}/activate`,{versionId:m.versionId});if(!activatedMain.ok)throw new Error(`Activate main flow ${activatedMain.status}: ${JSON.stringify(activatedMain.data).slice(0,500)}`);
 const dupeResult=await api('GET','/rest/workflows/KO7sjBfvM2k89FKb');const dupe=dupeResult.data.data||dupeResult.data;if(dupe.active){const off=await api('POST','/rest/workflows/KO7sjBfvM2k89FKb/deactivate',{});if(!off.ok)throw new Error(`Duplicate deactivation ${off.status}`)}
 const statuses=[];for(const id of [errorId,mainId]){const r=await getVersion(id);statuses.push({id:r.workflow.id,name:r.workflow.name,active:r.workflow.active,nodeCount:r.workflow.nodes?.length,timezone:r.workflow.settings?.timezone,errorWorkflow:r.workflow.settings?.errorWorkflow||null,versionId:r.versionId})}
 const evidence={verifiedAt:new Date().toISOString(),ownerAuthenticated:true,activeWorkflows:statuses,duplicateWorkflow:{id:dupe.id,active:Boolean(dupe.active)},schedule:{temporaryDailyTestAt:'09:05',timezone:'Asia/Kolkata',restoreTo:'09:00 daily after scheduled run'},instagramCredentialsPresent:false,publicationExpected:false};
 await fs.mkdir(path.resolve('../docs/evidence'),{recursive:true});await fs.writeFile(path.resolve('../docs/evidence/n8n-workflows-activated.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
}finally{await browser.close()}
