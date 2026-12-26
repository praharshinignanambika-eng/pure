import { loadEnvConfig } from '@next/env';
import { Timestamp } from 'firebase-admin/firestore';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { adminDb } from '../app/services/firebase-admin';

async function main() {
  loadEnvConfig(process.cwd());
  const root = resolve(process.cwd(), '..');
  const since = Timestamp.fromDate(new Date(Date.now() - 10 * 60 * 1000));
  const snapshot = await adminDb()
    .collection('users')
    .where('pushTokenUpdatedAt', '>=', since)
    .limit(20)
    .get();
  const tokens = snapshot.docs.flatMap((doc) => {
    const token = doc.get('pushToken');
    if (typeof token !== 'string' || token.length < 32) return [];
    return [{ token }];
  });
  const expoTokens = tokens.filter(({ token }) => /^(Expo|Exponent)PushToken\[/.test(token)).length;
  const nativeFcmTokens = tokens.filter(({ token }) => !/^(Expo|Exponent)PushToken\[/.test(token)).length;
  const evidence = {
    checkedAtUtc: new Date().toISOString(),
    windowMinutes: 10,
    recentTokenTimestampDocuments: snapshot.size,
    recentExpoTokens: expoTokens,
    recentNativeFcmTokens: nativeFcmTokens,
    tokenValuesRecorded: false,
    accountIdentifiersRecorded: false,
  };
  writeFileSync(
    resolve(root, 'docs/evidence/android-push-recent-registration-check.json'),
    `${JSON.stringify(evidence, null, 2)}\n`,
    'utf8',
  );
  console.log(JSON.stringify(evidence));
}

void main();
