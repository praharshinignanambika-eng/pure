import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
const base = 'https://pureflow-admin-six.vercel.app';
const catalogResponse = await fetch(`${base}/api/catalog`);
if (!catalogResponse.ok) throw new Error(`Catalog API returned ${catalogResponse.status}.`);
const catalog = await catalogResponse.json();
const runDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const products = [...catalog.products].sort((a, b) => a.id.localeCompare(b.id));
const index = Math.floor(Date.parse(`${runDate}T00:00:00.000Z`) / 86_400_000) % products.length;
const product = products[index];
if (!product?.imageUrl) throw new Error('Selected live product has no public reference image.');
const captionResponse = await fetch('http://127.0.0.1:8788/caption', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'X-Pureflow-Key': process.env.PUREFLOW_IMAGE_API_KEY },
  body: JSON.stringify({ product_name: product.name, category: product.category, verified_benefits: product.description || '', sku: product.sku || '' }),
  signal: AbortSignal.timeout(120000),
});
if (!captionResponse.ok) throw new Error(`Caption service returned ${captionResponse.status}.`);
const aiCaption = await captionResponse.json();
const reference = await fetch(product.imageUrl);
if (!reference.ok) throw new Error(`Product reference image returned ${reference.status}.`);
const form = new FormData();
form.set('product_name', product.name);
form.set('category', product.category);
form.set('verified_benefits', product.description || '');
form.set('reference_image', new Blob([await reference.arrayBuffer()], { type: reference.headers.get('content-type') || 'image/webp' }), `${product.id}.webp`);
const imageResponse = await fetch('http://127.0.0.1:8787/generate', {
  method: 'POST',
  headers: { 'X-Pureflow-Key': process.env.PUREFLOW_IMAGE_API_KEY },
  body: form,
  signal: AbortSignal.timeout(300000),
});
if (!imageResponse.ok) throw new Error(`Image service returned ${imageResponse.status}.`);
const bytes = Buffer.from(await imageResponse.arrayBuffer());
if (bytes.length < 10000 || bytes.length > 4 * 1024 * 1024 || !imageResponse.headers.get('content-type')?.startsWith('image/')) throw new Error('Generated image response failed basic type and size validation.');
const sha256 = createHash('sha256').update(bytes).digest('hex');
const safeName = product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const relative = `generated/ai-posts/${safeName}-${runDate}-${sha256.slice(0, 12)}.jpg`;
const outputPath = path.resolve(relative);
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, bytes);
const evidence = { generated: true, runDate, productId: product.id, productName: product.name, category: product.category, sku: product.sku, imagePath: `automation/${relative}`, imageBytes: bytes.length, imageContentType: imageResponse.headers.get('content-type'), sha256, captionModel: aiCaption.model, caption: aiCaption.caption, hashtags: aiCaption.hashtags, imageProvider: 'local Segmind-Vega (Apache-2.0)' };
await fs.writeFile(path.resolve('../docs/evidence/daily-ai-content-generated.json'), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify(evidence));
