import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const sqlite3=require('../node_modules/sqlite3');
const {parse:parseFlatted}=require('../node_modules/flatted');
const executionId=String(process.argv[2]||'14');
const dbPath=path.resolve('automation/runtime/.n8n/database.sqlite');
function get(db,sql,args=[]){return new Promise((resolve,reject)=>db.get(sql,args,(e,row)=>e?reject(e):resolve(row)))}
const db=new sqlite3.Database(dbPath,sqlite3.OPEN_READONLY);
try{
 const entity=await get(db,'SELECT id,workflowId,finished,mode,status,startedAt,stoppedAt FROM execution_entity WHERE id=?',[executionId]);
 const stored=await get(db,'SELECT CAST(data AS TEXT) AS data FROM execution_data WHERE executionId=?',[executionId]);
 if(!entity||!stored)throw new Error('Execution details were not found in the local n8n history.');
 const decoded=parseFlatted(stored.data);const rd=decoded.resultData||{};const runData=rd.runData||{};
 const stages=Object.entries(runData).map(([name,items])=>({name,hasError:Boolean(items?.[0]?.error)}));
 const error=rd.error||null;
 const claim=runData['Claim daily product slot']?.[0]?.data?.main?.[0]?.[0]?.json||{};
 const upload=runData['Upload AI image to public Vercel Blob']?.[0]?.data?.main?.[0]?.[0]?.json||{};
 const publish=runData['Publish Instagram post']?.[0]?.data?.main?.[0]?.[0]?.json||{};
 const evidence={observedAtUtc:new Date().toISOString(),executionId:entity.id,workflowId:entity.workflowId,mode:entity.mode,scheduledTriggerObserved:entity.mode==='trigger',finished:entity.finished,status:entity.status,startedAt:entity.startedAt,stoppedAt:entity.stoppedAt,lastNode:rd.lastNodeExecuted||null,errorNode:error?.node?.name||null,errorType:error?.name||null,errorHttpCode:error?.httpCode||null,errorMessage:String(error?.description||error?.message||'').replace(/(?:EAA|IGA|IGQ)[A-Za-z0-9._-]{40,}/g,'[REDACTED]').replace(/access_token[^&\s"}]+/gi,'access_token=[REDACTED]').replace(/Bearer\s+[^\s"}]+/gi,'Bearer [REDACTED]').slice(0,500),stages,productId:claim.productId||null,productName:claim.productName||claim.product?.name||null,publicImageUrl:upload.url||null,instagramMediaId:typeof publish.id==='string'?publish.id:null,finalFirestoreRecordReached:stages.some(s=>s.name==='Record confirmed Instagram publication')};
 const out=path.resolve('docs/evidence');await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,`n8n-execution-${entity.id}-safe.json`),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
}finally{db.close()}

