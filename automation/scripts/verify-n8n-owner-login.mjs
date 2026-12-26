import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
const baseUrl = 'http://127.0.0.1:5678';
const email = process.env.N8N_OWNER_EMAIL;
const password = process.env.N8N_OWNER_PASSWORD;
if (!email || !password) throw new Error('Owner credentials were not provided to the process environment.');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(`${baseUrl}/signin`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(url => !url.pathname.includes('/signin'), { timeout: 30000 });
  await page.waitForTimeout(1200);
  const evidenceDir = path.resolve(process.cwd(), '..', 'docs', 'evidence');
  await fs.mkdir(evidenceDir, { recursive: true });
  await page.screenshot({ path: path.join(evidenceDir, 'n8n-owner-authenticated.png'), fullPage: true });
  console.log(JSON.stringify({ authenticated: true, url: page.url(), title: await page.title(), screenshot: 'docs/evidence/n8n-owner-authenticated.png' }));
} finally { await browser.close(); }
