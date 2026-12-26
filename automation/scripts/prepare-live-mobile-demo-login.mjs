import fs from 'node:fs/promises';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const bookingId = 'BcfYlVU6UE5NpdnFDhFb';
const envText = await fs.readFile(new URL('../../admin/.env.local', import.meta.url), 'utf8');
function readEnv(name) {
  const line = envText.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`Required local environment value ${name} is unavailable.`);
  const raw = line.slice(name.length + 1).trim();
  return raw.startsWith('"') ? JSON.parse(raw) : raw;
}

if (!process.env.PUREFLOW_DEMO_PASSWORD || process.env.PUREFLOW_DEMO_PASSWORD.length < 24) {
  throw new Error('A secure in-memory test password was not provided.');
}
const account = JSON.parse(readEnv('FIREBASE_SERVICE_ACCOUNT_JSON'));
const app = getApps()[0] || initializeApp({ credential: cert({
  projectId: account.project_id,
  clientEmail: account.client_email,
  privateKey: account.private_key.replace(/\\n/g, '\n'),
}) });
try {
  const db = getFirestore(app);
  const bookingSnapshot = await db.collection('serviceBookings').doc(bookingId).get();
  if (!bookingSnapshot.exists) throw new Error('The live acceptance booking was not found.');
  const uid = String(bookingSnapshot.data()?.uid || '');
  if (!uid) throw new Error('The live acceptance booking has no customer UID.');
  const user = await getAuth(app).getUser(uid);
  if (!user.email?.endsWith('@invalid.example')) throw new Error('The acceptance user is not a reserved test-domain account.');
  await getAuth(app).updateUser(uid, { password: process.env.PUREFLOW_DEMO_PASSWORD, displayName: 'PUREFLOW Demo Customer' });
  const userRef = db.collection('users').doc(uid);
  const userSnapshot = await userRef.get();
  const profile = {
    uid,
    email: user.email,
    displayName: 'PUREFLOW Demo Customer',
    role: 'customer',
    updatedAt: FieldValue.serverTimestamp(),
    ...(userSnapshot.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
  };
  await userRef.set(profile, { merge: true });
  const result = {
    verifiedAtUtc: new Date().toISOString(),
    projectId: account.project_id,
    uid,
    email: user.email,
    displayName: 'PUREFLOW Demo Customer',
    role: 'customer',
    authPasswordReset: true,
    userProfileReadyForMobilePushRegistration: true,
    passwordStoredSeparatelyWithDpapi: true,
  };
  await fs.writeFile(new URL('../../automation/runtime/demo-customer-account-metadata.json', import.meta.url), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result));
} finally {
  process.env.PUREFLOW_DEMO_PASSWORD = '';
  await app.delete().catch(() => {});
}
