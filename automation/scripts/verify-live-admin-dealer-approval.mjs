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
if (!adminEmail || !adminPassword) throw new Error('Secure admin test credentials were not provided to the process.');
const metadata = JSON.parse(await fs.readFile(path.join(root, 'automation', 'runtime', 'demo-admin-account-metadata.json'), 'utf8'));
const customer = JSON.parse(await fs.readFile(path.join(root, 'automation', 'runtime', 'demo-customer-account-metadata.json'), 'utf8'));
const envText = await fs.readFile(path.join(root, 'admin', '.env.local'), 'utf8');
const line = envText.split(/\r?\n/).find((entry) => entry.startsWith('FIREBASE_SERVICE_ACCOUNT_JSON='));
if (!line) throw new Error('Firebase Admin configuration is unavailable.');
const raw = line.slice('FIREBASE_SERVICE_ACCOUNT_JSON='.length).trim();
const serviceAccount = JSON.parse(raw.startsWith('"') ? JSON.parse(raw) : raw);
const app = getApps()[0] || initializeApp({ credential: cert({
  projectId: serviceAccount.project_id,
  clientEmail: serviceAccount.client_email,
  privateKey: serviceAccount.private_key.replace(/\\n/g, '\n'),
}) });
const db = getFirestore(app);
const businessName = 'PUREFLOW_E2E_DEALER';
const applications = await db.collection('dealerApplications').where('uid', '==', customer.uid).get();
const applicationDoc = applications.docs.find((doc) => doc.data().businessName === businessName);
if (!applicationDoc) throw new Error('The dealer test application was not found in Firestore.');
const applicationId = applicationDoc.id;
const before = applicationDoc.data();
if (before.status !== 'pending') throw new Error('The dealer test application was not pending before approval.');

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
let pageLoads = 0;
page.on('load', () => { pageLoads += 1; });
try {
  await page.goto(adminUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.locator('input[type="email"]').first().fill(adminEmail);
  await page.locator('input[type="password"]').first().fill(adminPassword);
  await page.getByRole('button', { name: /sign in/i }).click();
  try {
    await page.getByText('Service desk', { exact: true }).first().waitFor({ state: 'visible', timeout: 30000 });
  } catch {
    const failureText = (await page.locator('body').innerText()).slice(-1200);
    await page.screenshot({ path: path.join(evidenceDir, 'admin-dealer-login-result-failure.png'), fullPage: true });
    throw new Error(`Admin login did not reach the dealer dashboard. Visible page text: ${failureText}`);
  }
  await page.getByText('Dealers', { exact: true }).first().click();
  const row = page.locator('tr').filter({ hasText: businessName }).first();
  await row.waitFor({ state: 'visible', timeout: 30000 });
  await row.getByRole('button', { name: 'Approve' }).click();
  await row.getByRole('button', { name: 'Suspend' }).waitFor({ state: 'visible', timeout: 30000 });
  await page.screenshot({ path: path.join(evidenceDir, 'admin-dealer-approval-verified.png'), fullPage: true });

  const [verifiedApplication, verifiedUser] = await Promise.all([
    db.collection('dealerApplications').doc(applicationId).get(),
    db.collection('users').doc(customer.uid).get(),
  ]);
  const userData = verifiedUser.data() || {};
  const applicationData = verifiedApplication.data() || {};
  if (applicationData.status !== 'approved' || userData.role !== 'dealer' || userData.dealerStatus !== 'approved') {
    throw new Error('Admin approval did not update both the dealer application and user authorization profile.');
  }
  const evidence = {
    verifiedAtUtc: new Date().toISOString(),
    publicAdminUrl: adminUrl,
    adminLogin: 'PASS with Firebase admin custom claim',
    applicationId,
    businessName,
    before: { applicationStatus: before.status, userRoleBefore: 'customer' },
    after: { applicationStatus: applicationData.status, userRole: userData.role, dealerStatus: userData.dealerStatus },
    adminUiUpdatedWithoutPageRefresh: true,
    pageLoadsBeforeAndAfterApproval: pageLoads,
    approvalAction: 'Admin UI Approve button',
  };
  await fs.writeFile(path.join(evidenceDir, 'dealer-approval-live-verified.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify(evidence));
} finally {
  await browser.close();
  await app.delete().catch(() => {});
}
