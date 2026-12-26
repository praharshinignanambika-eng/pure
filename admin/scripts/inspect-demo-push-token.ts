import { loadEnvConfig } from '@next/env';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { adminDb } from '../app/services/firebase-admin';

async function main() {
  loadEnvConfig(process.cwd());
  const root = resolve(process.cwd(), '..');
  const metadata = JSON.parse(readFileSync(resolve(root, 'automation/runtime/demo-customer-account-metadata.json'), 'utf8')) as { uid: string };
  const snapshot = await adminDb().collection('users').doc(metadata.uid).get();
  const data = snapshot.data() ?? {};
  const token = typeof data.pushToken === 'string' ? data.pushToken : '';
  const evidence = {
    checkedAtUtc: new Date().toISOString(),
    profileExists: snapshot.exists,
    pushTokenPresent: token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['),
    pushTokenUpdatedAtPresent: Boolean(data.pushTokenUpdatedAt),
    platform: 'android-emulator',
    tokenValueRecorded: false,
  };
  writeFileSync(resolve(root, 'docs/evidence/android-push-token-registration-check.json'), `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(evidence));
}

void main();
