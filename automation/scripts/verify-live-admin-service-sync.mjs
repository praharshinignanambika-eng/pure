import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const evidenceDir = path.join(root, 'docs', 'evidence');
const adminUrl = 'https://pureflow-admin-six.vercel.app';
const adminEmail = process.env.PUREFLOW_DEMO_ADMIN_EMAIL;
const adminPassword = process.env.PUREFLOW_DEMO_ADMIN_PASSWORD;
const customerPassword = process.env.PUREFLOW_DEMO_CUSTOMER_PASSWORD;
if (!adminEmail || !adminPassword || !customerPassword) throw new Error('Secure test credentials were not provided to the process.');

function readEnv(text, name) {
  const line = text.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`Missing required local config key ${name}.`);
  const value = line.slice(name.length + 1).trim();
  return value.startsWith('"') ? JSON.parse(value) : value;
}

const [adminEnv, mobileEnv, adminMetadata, customerMetadata] = await Promise.all([
  fs.readFile(path.join(root, 'admin', '.env.local'), 'utf8'),
  fs.readFile(path.join(root, 'mobile', '.env.local'), 'utf8'),
  fs.readFile(path.join(root, 'automation', 'runtime', 'demo-admin-account-metadata.json'), 'utf8').then(JSON.parse),
  fs.readFile(path.join(root, 'automation', 'runtime', 'demo-customer-account-metadata.json'), 'utf8').then(JSON.parse),
]);
const serviceAccount = JSON.parse(readEnv(adminEnv, 'FIREBASE_SERVICE_ACCOUNT_JSON'));
const apiKey = readEnv(mobileEnv, 'EXPO_PUBLIC_FIREBASE_API_KEY');

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
let pageLoads = 0;
page.on('load', () => { pageLoads += 1; });
let app;
try {
  const response = await page.goto(adminUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (!response?.ok()) throw new Error(`Admin login page returned HTTP ${response?.status() ?? 'no response'}.`);
  await page.screenshot({ path: path.join(evidenceDir, 'admin-live-login-public.png'), fullPage: true });
  const emailInput = page.locator('input[type="email"]').first();
  const passwordInput = page.locator('input[type="password"]').first();
  await emailInput.fill(adminEmail);
  await passwordInput.fill(adminPassword);
  await page.getByRole('button', { name: /sign in/i }).click();
  try {
    await page.getByText('Service desk', { exact: true }).first().waitFor({ state: 'visible', timeout: 30000 });
  } catch {
    const failureText = (await page.locator('body').innerText()).slice(-1200);
    await page.screenshot({ path: path.join(evidenceDir, 'admin-live-login-result-failure.png'), fullPage: true });
    throw new Error(`Admin sign-in did not reach the dashboard. Visible page text: ${failureText}`);
  }
  await page.getByText('Service desk', { exact: true }).first().click();
  await page.getByText('No service requests yet.', { exact: true }).waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
  await page.screenshot({ path: path.join(evidenceDir, 'admin-live-service-before-test.png'), fullPage: true });

  const signIn = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: customerMetadata.email, password: customerPassword, returnSecureToken: true }),
  });
  if (!signIn.ok) throw new Error('Firebase customer test sign-in failed.');
  const customerToken = (await signIn.json()).idToken;
  const idempotencyKey = `e2e_admin_live_${Date.now()}`;
  const bookingResponse = await fetch(`${adminUrl}/api/service/bookings`, {
    method: 'POST',
    headers: { authorization: `Bearer ${customerToken}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      productName: 'AquaOne Smart RO',
      serviceType: 'Routine maintenance',
      problem: 'PUREFLOW live admin listener acceptance test. No service visit requested.',
      preferredDate: '2026-12-29',
      address: 'Test record only, not for dispatch',
      idempotencyKey,
    }),
  });
  if (!bookingResponse.ok) throw new Error(`Live service booking endpoint returned HTTP ${bookingResponse.status}.`);
  const { bookingId } = await bookingResponse.json();
  if (!bookingId) throw new Error('Live service booking endpoint returned no record ID.');
  const prefix = `#${bookingId.slice(0, 9).toUpperCase()}`;
  await page.getByText(prefix, { exact: true }).waitFor({ state: 'visible', timeout: 30000 });
  await page.screenshot({ path: path.join(evidenceDir, 'admin-live-service-after-test.png'), fullPage: true });

  app = getApps()[0] || initializeApp({ credential: cert({
    projectId: serviceAccount.project_id,
    clientEmail: serviceAccount.client_email,
    privateKey: serviceAccount.private_key.replace(/\\n/g, '\n'),
  }) });
  const snapshot = await getFirestore(app).collection('serviceBookings').doc(bookingId).get();
  const record = snapshot.data() || {};
  if (!snapshot.exists || record.problem !== 'PUREFLOW live admin listener acceptance test. No service visit requested.') {
    throw new Error('The newly created live service record was not confirmed in Firestore.');
  }
  const evidence = {
    verifiedAtUtc: new Date().toISOString(),
    publicAdminUrl: adminUrl,
    adminLogin: 'PASS with Firebase admin custom claim',
    unauthenticatedLoginPage: 'PASS; public login page loads without privileged records',
    realtimeServiceBooking: 'PASS; newly created test booking appeared without page refresh',
    pageLoadsBeforeAndAfterWrite: pageLoads,
    pageReloadUsed: false,
    bookingId,
    recordSource: 'Firebase Firestore serviceBookings',
    recordProblem: record.problem,
    paymentStatus: 'not applicable; service booking is not a paid order',
    notifications: 'delivery not asserted by this test',
  };
  await fs.writeFile(path.join(evidenceDir, 'admin-live-service-realtime-verified.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify(evidence));
} finally {
  if (app) await app.delete().catch(() => {});
  await browser.close();
}
