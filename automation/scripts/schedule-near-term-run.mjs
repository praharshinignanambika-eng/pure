import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const id='AJ9rMu5wskzJLnQI', base='http://127.0.0.1:5678';
const wfPath='pureflow-instagram-daily.json';
const runAt=new Date(Date.now()+5*60*1000);
const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(runAt).map(p=>[p.type,p.value]));
const workflow=JSON.parse(await fs.readFile(wfPath,'utf8'));
const schedule=workflow.nodes.find(n=>n.name==='Daily 09:00 IST');
if(!schedule) throw new Error('Daily schedule node missing');
schedule.parameters.rule.interval[0].triggerAtHour=Number(parts.hour);
schedule.parameters.rule.interval[0].triggerAtMinute=Number(parts.minute);
await fs.writeFile(wfPath,JSON.stringify(workflow,null,2)+'\n');
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage(); await page.goto(`${base}/signin`,{waitUntil:'domcontentloaded',timeout:30000});
 if(page.url().includes('/signin')) { await page.locator('input[type="email"]').fill(process.env.N8N_OWNER_EMAIL); await page.locator('input[type="password"]').fill(process.env.N8N_OWNER_PASSWORD); await page.getByRole('button',{name:'Sign in'}).click(); await page.waitForURL(u=>!u.pathname.includes('/signin'),{timeout:30000}); }
 const api=(method,url,payload)=>page.evaluate(async({method,url,payload})=>{const headers={'browser-id':localStorage.getItem('n8n-browserId')||'','content-type':'application/json'};const r=await fetch(url,{method,headers,...(payload===undefined?{}:{body:JSON.stringify(payload)})});const text=await r.text();let data;try{data=JSON.parse(text)}catch{data=text};return{ok:r.ok,status:r.status,data}},{method,url,payload});
 const before=await api('GET',`/rest/workflows/${id}`); if(!before.ok) throw new Error(`workflow GET ${before.status}`); const bw=before.data.data||before.data;
 if(bw.active){const off=await api('POST',`/rest/workflows/${id}/deactivate`,{});if(!off.ok)throw new Error(`deactivate ${off.status}`)}
 const updated=await api('PATCH',`/rest/workflows/${id}`,{name:workflow.name,nodes:workflow.nodes,connections:workflow.connections,settings:workflow.settings,staticData:workflow.staticData});if(!updated.ok)throw new Error(`update ${updated.status}`);
 const current=await api('GET',`/rest/workflows/${id}`);const w=current.data.data||current.data;
 const on=await api('POST',`/rest/workflows/${id}/activate`,{versionId:w.versionId});if(!on.ok)throw new Error(`activate ${on.status}`);
 const check=await api('GET',`/rest/workflows/${id}`);const live=check.data.data||check.data;const liveNode=live.nodes.find(n=>n.name==='Daily 09:00 IST');
 const tokenStored=await fs.stat(new URL('../runtime/meta-instagram-access-token.dpapi',import.meta.url)).then(()=>true,()=>false);const evidence={verifiedAtUtc:new Date().toISOString(),workflowId:id,active:live.active,timezone:live.settings?.timezone,nodeCount:live.nodes?.length,scheduledHourAsiaKolkata:liveNode?.parameters?.rule?.interval?.[0]?.triggerAtHour,scheduledMinuteAsiaKolkata:liveNode?.parameters?.rule?.interval?.[0]?.triggerAtMinute,plannedRunAt:runAt.toISOString(),scheduleSource:'n8n schedule trigger',manualExecutionIssued:false,publicationAuthorizationConfigured:tokenStored,instagramPublicationExpected:tokenStored,tokenStoredWithWindowsDpapi:tokenStored};
 await fs.mkdir('../docs/evidence',{recursive:true});await fs.writeFile('../docs/evidence/n8n-near-term-scheduled-test.json',JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
} finally {await browser.close()}

