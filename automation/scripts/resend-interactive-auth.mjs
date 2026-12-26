import { chromium } from 'playwright';
import { createInterface } from 'node:readline';

const browser = await chromium.launch({ headless: false, args: ['--start-maximized'] });
const context = await browser.newContext({ viewport: null });
const page = await context.newPage();
const safeState = async () => page.evaluate(() => ({
  origin: location.origin,
  path: location.pathname,
  title: document.title,
  headings: [...document.querySelectorAll('h1,h2')].map((item) => item.innerText.trim()).filter(Boolean).slice(0, 6),
  buttons: [...document.querySelectorAll('button')].map((item) => item.innerText.trim()).filter(Boolean).slice(0, 12),
  inputTypes: [...document.querySelectorAll('input')].map((item) => ({ type: item.type, placeholder: item.placeholder })),
}));

try {
  await page.goto('https://resend.com/signup', { waitUntil: 'domcontentloaded', timeout: 45000 });
  if (new URL(page.url()).hostname !== 'resend.com') throw new Error('Official Resend domain check failed.');
  await page.getByRole('button', { name: 'Log in with Google' }).click();
  await page.waitForTimeout(1500);
  console.log(JSON.stringify({ event: 'oauth_page_opened', state: await safeState() }));
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of input) {
    const command = line.trim();
    if (command === 'status') console.log(JSON.stringify({ event: 'browser_status', state: await safeState() }));
    else if (command === 'close') break;
    else console.log(JSON.stringify({ event: 'unsupported_command', accepted: ['status', 'close'] }));
  }
} finally {
  await browser.close();
}
