import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
const imagePath = new URL('../generated/ai-posts/aquaone-smart-ro-34dcea699e72.jpg', import.meta.url);
const body = await fs.readFile(imagePath);
const upload = await fetch('https://pureflow-admin-six.vercel.app/api/automation/image', {
  method: 'POST',
  headers: {
    authorization: `Bearer ${process.env.PUREFLOW_MARKETING_UPLOAD_SECRET}`,
    'content-type': 'image/jpeg',
    'x-pureflow-product-id': 'pf-01-01',
    'x-pureflow-run-date': '2026-12-26',
  },
  body,
});
const uploadBody = await upload.json();
if (!upload.ok || !uploadBody.url) throw new Error(`Upload failed with HTTP ${upload.status}: ${JSON.stringify(uploadBody)}`);
const publicResponse = await fetch(uploadBody.url);
const publicBytes = Buffer.from(await publicResponse.arrayBuffer());
const digest = createHash('sha256').update(body).digest('hex');
const publicDigest = createHash('sha256').update(publicBytes).digest('hex');
if (!publicResponse.ok || digest !== publicDigest) throw new Error('Public URL verification did not match uploaded bytes.');
console.log(JSON.stringify({ uploaded: true, status: upload.status, publicStatus: publicResponse.status, url: uploadBody.url, pathname: uploadBody.pathname, bytes: publicBytes.length, contentType: publicResponse.headers.get('content-type'), sha256: digest }));
