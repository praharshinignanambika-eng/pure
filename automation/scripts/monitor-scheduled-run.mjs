import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
const workflowId='AJ9rMu5wskzJLnQI', base='http://127.0.0.1:5678';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();await page.goto(`${base}/signin`,{waitUntil:'domcontentloaded',timeout:30000});
 if(page.url().includes('/signin')){await page.locator('input[type="email"]').fill(process.env.N8N_OWNER_EMAIL);await page.locator('input[type="password"]').fill(process.env.N8N_OWNER_PASSWORD);await page.getByRole('button',{name:'Sign in'}).click();await page.waitForURL(u=>!u.pathname.includes('/signin'),{timeout:30000});}
 const read=async()=>page.evaluate(async id=>{const h={'browser-id':localStorage.getItem('n8n-browserId')||''};const r=await fetch('/rest/executions?limit=25&includeData=false',{headers:h});const j=await r.json();if(!r.ok)throw new Error(`Execution list HTTP ${r.status}`);return j.data?.results||[]},workflowId);
 const deadline=Date.now()+8*60*1000;let found=null;
 while(Date.now()<deadline&&!found){const all=await read();found=all.find(x=>x.workflowId===workflowId&&x.mode==='trigger')||null;if(!found)await new Promise(r=>setTimeout(r,10000));}
 if(!found)throw new Error('No scheduled trigger execution was observed within the monitoring window. No manual workflow execution was issued.');
 let full=null;const stopAt=Date.now()+4*60*1000;
 while(Date.now()<stopAt){full=await page.evaluate(async id=>{const h={'browser-id':localStorage.getItem('n8n-browserId')||''};const r=await fetch(`/rest/executions/${id}?includeData=true`,{headers:h});const text=await r.text();let j;try{j=JSON.parse(text)}catch{j={text}};return {status:r.status,data:j.data||j}},found.id);if(full.status!==200)throw new Error(`Execution detail HTTP ${full.status}`);const value=full.data;if(value.finished||value.stoppedAt)break;await new Promise(r=>setTimeout(r,10000));}
 const result=full?.data||{};const runData=result.data?.resultData?.runData||result.resultData?.runData||{};
 const stages=Object.entries(runData).map(([name,items])=>({name,items:Array.isArray(items)?items.length:0,hasError:Boolean(items?.[0]?.error)}));
 const evidence={observedAt:new Date().toISOString(),scheduledExecutionId:found.id,workflowId,workflowName:found.workflowName||'PUREFLOW daily Instagram product post',mode:found.mode,status:result.status||found.status,startedAt:result.startedAt||found.startedAt,stoppedAt:result.stoppedAt||found.stoppedAt,finished:Boolean(result.finished),executedStages:stages,instagramPublicationAttempted:stages.some(s=>s.name==='Publish Instagram post'),note:'This scheduled run was not manually executed. Instagram credentials are absent, so successful publication is not expected.'};
 await fs.mkdir(path.resolve('../docs/evidence'),{recursive:true});await fs.writeFile(path.resolve('../docs/evidence/n8n-scheduled-execution-nonpublication.json'),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
}finally{await browser.close()}
