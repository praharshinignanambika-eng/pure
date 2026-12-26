import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { createRemoteJWKSet, jwtVerify } from 'jose';

function serviceApp(){
  if(getApps().length)return getApps()[0];
  const raw=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if(!raw)throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');
  const account=JSON.parse(raw) as {project_id:string;client_email:string;private_key:string};
  return initializeApp({credential:cert({projectId:account.project_id,clientEmail:account.client_email,privateKey:account.private_key.replace(/\\n/g,'\n')})});
}
const firebaseKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
export async function verifyFirebaseIdToken(token:string){
  const projectId=process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if(!projectId)throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is not configured.');
  const{payload}=await jwtVerify(token,firebaseKeys,{issuer:`https://securetoken.google.com/${projectId}`,audience:projectId,algorithms:['RS256'],clockTolerance:60,maxTokenAge:'1h'});
  if(typeof payload.sub!=='string'||!payload.sub||payload.sub.length>128)throw new Error('Firebase token subject is invalid.');
  return{...payload,uid:payload.sub,email:typeof payload.email==='string'?payload.email:undefined,admin:payload.admin===true};
}
export function adminDb(){return getFirestore(serviceApp());}
export function adminMessaging(){return getMessaging(serviceApp());}
