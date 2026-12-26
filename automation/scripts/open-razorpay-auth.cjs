const path = require('node:path');
const { chromium } = require('playwright');

const profile = path.resolve(__dirname, '..', 'runtime', 'provider-auth', 'razorpay');

async function main() {
  const context = await chromium.launchPersistentContext(profile, {
    headless: false,
    viewport: null,
    args: ['--start-maximized'],
  });
  const page = context.pages()[0] || await context.newPage();
  await page.goto('https://dashboard.razorpay.com/app/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const origin = new URL(page.url()).origin;
  if (!['https://dashboard.razorpay.com', 'https://accounts.razorpay.com'].includes(origin)) throw new Error('Razorpay navigation left the expected official dashboard/authentication domains.');
  console.log(JSON.stringify({ origin, title: await page.title(), persistentProfile: true }));
  console.log('Use the visible official Razorpay browser window for any required owner sign-in. Type `status` here to recheck the page, or `close` to close it.');

  process.stdin.setEncoding('utf8');
  process.stdin.resume();
  process.stdin.on('data', async (chunk) => {
    const command = chunk.trim().toLowerCase();
    if (command === 'close') {
      await context.close();
      process.exit(0);
    }
    if (command === 'status') {
      const current = context.pages()[0];
      if (!current) return console.log(JSON.stringify({ closed: true }));
      console.log(JSON.stringify({ origin: new URL(current.url()).origin, title: await current.title() }));
    }
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Unable to open official Razorpay authentication.');
  process.exitCode = 1;
});
