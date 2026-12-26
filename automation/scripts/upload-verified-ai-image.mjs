import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root=path.resolve('..');
const manifest=JSON.parse(await fs.readFile(path.join(root,'docs/evidence/daily-ai-content-generated.json'),'utf8'));
const image=await fs.readFile(path.join(root,manifest.imagePath));
const sha256=createHash('sha256').update(image).digest('hex');
if(sha256!==manifest.sha256) throw new Error('Generated AI image checksum mismatch.');
if(!process.env.PUREFLOW_MARKETING_UPLOAD_SECRET) throw new Error('Protected image upload secret is unavailable to this process.');
const response=await fetch('https://pureflow-admin-six.vercel.app/api/automation/image',{method:'POST',headers:{authorization:`Bearer ${process.env.PUREFLOW_MARKETING_UPLOAD_SECRET}`,'content-type':manifest.imageContentType,'x-pureflow-product-id':manifest.productId,'x-pureflow-run-date':manifest.runDate},body:image});
let body=null;try{body=await response.json()}catch{}
if(!response.ok||!body?.url) throw new Error(`Protected public image upload failed with HTTP ${response.status}.`);
const publicResponse=await fetch(body.url);const publicBytes=Buffer.from(await publicResponse.arrayBuffer());
const publicHash=createHash('sha256').update(publicBytes).digest('hex');
if(!publicResponse.ok||publicHash!==sha256) throw new Error('Public image did not match the generated AI bytes.');
const evidence={uploadedAtUtc:new Date().toISOString(),productId:manifest.productId,productName:manifest.productName,imageProvider:manifest.imageProvider,contentType:publicResponse.headers.get('content-type'),bytes:publicBytes.length,sha256,publicUrl:body.url,pathname:body.pathname,publicFetchStatus:publicResponse.status,bytesVerified:true};
await fs.writeFile(path.join(root,'docs/evidence/ai-image-public-blob-verified.json'),JSON.stringify(evidence,null,2)+'\n');
console.log(JSON.stringify(evidence));
