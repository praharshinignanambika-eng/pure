import fs from 'node:fs/promises';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const email = process.env.PUREFLOW_DEMO_ADMIN_EMAIL;
const password = process.env.PUREFLOW_DEMO_ADMIN_PASSWORD;
if (!email?.endsWith('@invalid.example') || !password || password.length < 32) {
  throw new Error('Use a reserved .invalid.example email and a generated password of at least 32 characters.');
}
const envText = await fs.readFile('.env.local', 'utf8');
const line = envText.split(/\r?\n/).find((entry) => entry.startsWith('FIREBASE_SERVICE_ACCOUNT_JSON='));
if (!line) throw new Error('Firebase Admin configuration is unavailable.');
const raw = line.slice('FIREBASE_SERVICE_ACCOUNT_JSON='.length).trim();
const account = JSON.parse(raw.startsWith('"') ? JSON.parse(raw) : raw);
const app = getApps()[0] || initializeApp({ credential: cert({
  projectId: account.project_id,
  clientEmail: account.client_email,
  privateKey: account.private_key.replace(/\\n/g, '\n'),
}) });

try {
  const auth = getAuth(app);
  let user;
  try {
    user = await auth.getUserByEmail(email);
    throw new Error('Refusing to reuse an existing demo-admin email.');
  } catch (error) {
    if (error?.code !== 'auth/user-not-found') throw error;
  }
  user = await auth.createUser({ email, password, displayName: 'PUREFLOW Demo Admin', disabled: false });
  await auth.setCustomUserClaims(user.uid, { admin: true });
  await getFirestore(app).collection('users').doc(user.uid).set({
    uid: user.uid,
    email,
    displayName: 'PUREFLOW Demo Admin',
    role: 'admin',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  console.log(JSON.stringify({
    createdAtUtc: new Date().toISOString(),
    projectId: account.project_id,
    uid: user.uid,
    email,
    role: 'admin',
    customClaimAdmin: true,
    passwordStoredSeparatelyWithDpapi: true,
  }));
} finally {
  await app.delete().catch(() => {});
}
