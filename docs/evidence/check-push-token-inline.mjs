import fs from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
const meta=JSON.parse(fs.readFileSync('../automation/runtime/demo-customer-account-metadata.json','utf8'));
const env=fs.readFileSync('.env.local','utf8'); const line=env.split(/\r?\n/).find(x=>x.startsWith('FIREBASE_SERVICE_ACCOUNT_JSON=')); if(!line) throw new Error('Firebase Admin configuration missing');
const raw=line.slice('FIREBASE_SERVICE_ACCOUNT_JSON='.length).trim(); const account=JSON.parse(raw.startsWith('"')?JSON.parse(raw):raw);
const app=initializeApp({credential:cert({projectId:account.project_id,clientEmail:account.client_email,privateKey:account.private_key.replace(/\\n/g,'\n')})});
const snap=await getFirestore(app).collection('users').doc(meta.uid).get(); const data=snap.data()||{}; const token=typeof data.pushToken==='string'?data.pushToken:'';
console.log(JSON.stringify({checkedAtUtc:new Date().toISOString(),projectId:account.project_id,uid:meta.uid,userDocExists:snap.exists,pushTokenPresent:!!token,pushTokenType:token.startsWith('ExponentPushToken[')?'expo':'other-or-unknown',pushTokenUpdatedAt:data.pushTokenUpdatedAt?.toDate?.()?.toISOString()||null})); await app.delete();
