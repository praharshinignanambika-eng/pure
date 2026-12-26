import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
const raw=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const uid=process.env.PUREFLOW_ADMIN_UID;
if(!raw||!uid)throw new Error('Set FIREBASE_SERVICE_ACCOUNT_JSON and PUREFLOW_ADMIN_UID. This script must only be run by the project owner.');
const account=JSON.parse(raw) as {project_id:string;client_email:string;private_key:string};
if(!getApps().length)initializeApp({credential:cert({projectId:account.project_id,clientEmail:account.client_email,privateKey:account.private_key.replace(/\\n/g,'\n')})});
async function main(){const targetUid=uid as string;const auth=getAuth();const user=await auth.getUser(targetUid);await auth.setCustomUserClaims(targetUid,{...user.customClaims,admin:true});console.log(`Admin claim provisioned for UID ${targetUid}. Ask the user to sign out and back in.`);}
main().catch(error=>{console.error('Admin claim provisioning failed.',error);process.exitCode=1;});
