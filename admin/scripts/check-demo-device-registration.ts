import { loadEnvConfig } from '@next/env';
import { cert, deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

async function main() {
  loadEnvConfig(process.cwd());
  const root = resolve(process.cwd(), '..');
  const metadata = JSON.parse(
    readFileSync(resolve(root, 'automation/runtime/demo-customer-account-metadata.json'), 'utf8'),
  ) as { uid: string };
  const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '') as {
    project_id: string;
    client_email: string;
    private_key: string;
  };
  const app = getApps()[0] ?? initializeApp({
    credential: cert({
      projectId: account.project_id,
      clientEmail: account.client_email,
      privateKey: account.private_key.replace(/\\n/g, '\n'),
    }),
  });
  const authUser = await getAuth(app).getUser(metadata.uid);
  const userSnapshot = await getFirestore(app).collection('users').doc(metadata.uid).get();
  const data = userSnapshot.data() ?? {};
  const token = typeof data.pushToken === 'string' ? data.pushToken : '';
  const signedInAt = authUser.metadata.lastSignInTime
    ? new Date(authUser.metadata.lastSignInTime).toISOString()
    : null;
  const tokenUpdatedAt = data.pushTokenUpdatedAt?.toDate?.()?.toISOString?.() ?? null;
  const evidence = {
    checkedAtUtc: new Date().toISOString(),
    accountExists: true,
    signedInAtUtc: signedInAt,
    signedInWithinTenMinutes: Boolean(signedInAt && Date.now() - Date.parse(signedInAt) < 10 * 60 * 1000),
    userProfileExists: userSnapshot.exists,
    nativeFcmTokenPresent: token.length > 100 && !token.startsWith('ExponentPushToken[') && !token.startsWith('ExpoPushToken['),
    tokenUpdatedAtUtc: tokenUpdatedAt,
    tokenUpdatedWithinTenMinutes: Boolean(tokenUpdatedAt && Date.now() - Date.parse(tokenUpdatedAt) < 10 * 60 * 1000),
    credentialValuesRecorded: false,
    accountIdentifiersRecorded: false,
  };
  writeFileSync(resolve(root, 'docs/evidence/android-fcm-device-registration.json'), `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(evidence));
  await deleteApp(app);
}

void main();
