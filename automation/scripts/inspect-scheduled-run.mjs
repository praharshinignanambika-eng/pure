import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const base='http://127.0.0.1:5678';
const id=Number(process.env.N8N_EXECUTION_ID||3);
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage();
 await page.goto(`${base}/signin`,{waitUntil:'domcontentloaded',timeout:20000});
 if(page.url().includes('/signin')) {
  await page.locator('input[type="email"]').fill(process.env.N8N_OWNER_EMAIL);
  await page.locator('input[type="password"]').fill(process.env.N8N_OWNER_PASSWORD);
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.waitForURL(u=>!u.pathname.includes('/signin'),{timeout:20000});
 }
 const record=await page.evaluate(async id=>{
  const headers={'browser-id':localStorage.getItem('n8n-browserId')||''};
  const res=await fetch(`/rest/executions/${id}?includeData=true`,{headers});
  const json=await res.json(); const e=json.data||json;
  let data=e.data||{};
  // n8n may double-encode the execution payload depending on the SQLite/REST
  // serialization path. Decode boundedly so stage names are not silently lost.
  for(let depth=0;depth<3&&typeof data==='string';depth++){
   try{data=JSON.parse(data)}catch{data={};break}
  }
  const rd=data.resultData||{}; const runData=rd.runData||{};
  const message = typeof rd.error?.message === 'string' ? rd.error.message : '';
  const safeMessage = message.replace(/Bearer\s+[^\s"']+/gi, 'Bearer [REDACTED]').replace(/https?:\/\/[^\s"']+/gi, '[URL REDACTED]').slice(0, 700);
  const nodeErrors = Object.entries(runData).flatMap(([name, runs]) => {
    const error = runs?.[0]?.error;
    if (!error) return [];
    const detail = typeof error.message === 'string' ? error.message.replace(/Bearer\s+[^\s"']+/gi, 'Bearer [REDACTED]').replace(/https?:\/\/[^\s"']+/gi, '[URL REDACTED]').slice(0, 500) : null;
    return [{ name, message: detail }];
  });
  return {http:res.status,id:e.id||id,status:e.status||null,mode:e.mode||null,finished:Boolean(e.finished),startedAt:e.startedAt||null,stoppedAt:e.stoppedAt||null,lastNode:rd.lastNodeExecuted||null,nodes:Object.keys(runData),nodeErrors,errorPresent:Boolean(rd.error),errorName:rd.error?.name||null,errorMessage:safeMessage||null};
 },id);
 if(record.http!==200) throw new Error(`Execution query returned HTTP ${record.http}`);
 const evidence={observedAt:new Date().toISOString(),...record,n8nWorkflowId:'AJ9rMu5wskzJLnQI',source:'authenticated n8n execution history',manualExecutionIssued:false,instagramPublicationVerified:false};
 const out='docs/evidence/n8n-scheduled-execution-after-secret-refresh.json';
 await fs.mkdir('docs/evidence',{recursive:true});
 await fs.writeFile(out,JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
} finally { await browser.close(); }
