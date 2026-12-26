import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const workflowId='AJ9rMu5wskzJLnQI';
const base='http://127.0.0.1:5678';
const automationRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const evidenceDir=path.resolve(automationRoot,'..','docs','evidence');
const require=createRequire(import.meta.url);
const sqlite3=require('../node_modules/sqlite3');
const db=new sqlite3.Database(path.resolve(automationRoot,'runtime','.n8n','database.sqlite'),sqlite3.OPEN_READONLY);
const getExecution=id=>new Promise((resolve,reject)=>db.get('SELECT id,workflowId,finished,mode,status,startedAt,stoppedAt FROM execution_entity WHERE id=?',[id],(error,row)=>error?reject(error):resolve(row)));
const cutoff=Date.now();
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
  const list=async()=>page.evaluate(async()=>{const headers={'browser-id':localStorage.getItem('n8n-browserId')||''};const r=await fetch('/rest/executions?limit=50&includeData=false',{headers});const j=await r.json();if(!r.ok)throw new Error(`execution list HTTP ${r.status}`);return j.data?.results||[]});
  let run=null; const deadline=Date.now()+10*60*1000;
  while(Date.now()<deadline){run=(await list()).find(x=>x.workflowId===workflowId&&x.mode==='trigger'&&Date.parse(x.startedAt)>cutoff);if(run)break;await new Promise(r=>setTimeout(r,5000));}
  if(!run) throw new Error('No scheduled n8n trigger execution was observed. No manual execution was issued.');
  let record=null;
  const finishBy=Date.now()+5*60*1000;
  while(Date.now()<finishBy){record=await getExecution(run.id);if(record&&(record.finished||record.status==='error'||record.status==='success'))break;await new Promise(r=>setTimeout(r,5000));}
  if(!record)throw new Error('Scheduled execution disappeared from local n8n history.');
  const analysis=JSON.parse(execFileSync(process.execPath,[path.resolve(automationRoot,'scripts','analyze-scheduled-execution.mjs'),String(record.id)],{cwd:automationRoot,encoding:'utf8',timeout:30000}));
  const evidence={observedAtUtc:new Date().toISOString(),workflowId,executionId:String(record.id),executionMode:record.mode,scheduledTriggerObserved:record.mode==='trigger',manualExecutionIssued:false,status:record.status,finished:Boolean(record.finished),startedAt:record.startedAt,stoppedAt:record.stoppedAt,lastNode:analysis.lastNode,instagramAuthorizationBranchReached:analysis.stages.some(s=>s.name==='Create Instagram image container'||s.name==='Publish Instagram post'),instagramContainerAttempted:analysis.stages.some(s=>s.name==='Create Instagram image container'),instagramPublicationAttempted:analysis.stages.some(s=>s.name==='Publish Instagram post'),publicationId:analysis.instagramMediaId,finalFirestoreRecordReached:analysis.finalFirestoreRecordReached,stages:analysis.stages};
  await fs.mkdir(evidenceDir,{recursive:true});const name=`instagram-scheduled-run-${new Date().toISOString().replaceAll(':','-')}.json`;await fs.writeFile(path.join(evidenceDir,name),JSON.stringify(evidence,null,2)+'\n');await fs.writeFile(path.join(evidenceDir,'instagram-scheduled-run-latest.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify({...evidence,evidenceFile:`docs/evidence/${name}`}));
} finally {await browser.close();db.close();}
