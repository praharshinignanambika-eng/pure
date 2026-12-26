import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { categories, products } from '../../shared/catalog';

const raw=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if(!raw)throw new Error('Set FIREBASE_SERVICE_ACCOUNT_JSON to a service-account JSON string before seeding.');
const credential=JSON.parse(raw) as {project_id:string;client_email:string;private_key:string};
if(!credential.project_id||!credential.client_email||!credential.private_key)throw new Error('Service account JSON is missing project_id, client_email, or private_key.');
if(!getApps().length)initializeApp({credential:cert({projectId:credential.project_id,clientEmail:credential.client_email,privateKey:credential.private_key.replace(/\\n/g,'\n')})});
const db=getFirestore();
db.settings({ ignoreUndefinedProperties: true });

async function main(){
  const categoryBatch=db.batch();
  for(const name of categories){const id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');categoryBatch.set(db.collection('categories').doc(id),{name,slug:id,createdAt:new Date().toISOString()},{merge:true});}
  await categoryBatch.commit();
  const batchSize=400;
  for(let start=0;start<products.length;start+=batchSize){
    const batch=db.batch();
    for(const product of products.slice(start,start+batchSize)){
      const dealerPrice=Math.round(product.price*0.76);
      batch.set(db.collection('products').doc(product.id),{...product,updatedAt:new Date().toISOString()},{merge:true});
      batch.set(db.collection('dealerPricing').doc(product.id),{productId:product.id,dealerPrice,updatedAt:new Date().toISOString()},{merge:true});
    }
    await batch.commit();
  }
  console.log(`Seeded ${products.length} PUREFLOW catalog products into ${credential.project_id}.`);
}
main().catch(error=>{console.error('Product seed failed.',error);process.exitCode=1;});
