import { loadEnvConfig } from '@next/env';
import { Timestamp } from 'firebase-admin/firestore';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { adminDb, adminMessaging } from '../app/services/firebase-admin';

async function main() {
  loadEnvConfig(process.cwd());
  const root = resolve(process.cwd(), '..');
  const since = Timestamp.fromDate(new Date(Date.now() - 10 * 60 * 1000));
  const snapshot = await adminDb()
    .collection('users')
    .where('pushTokenUpdatedAt', '>=', since)
    .limit(5)
    .get();
  const candidates = snapshot.docs.flatMap((doc) => {
    const token = doc.get('pushToken');
    return typeof token === 'string' && token.length >= 32 && !/^(Expo|Exponent)PushToken\[/.test(token)
      ? [{ token }]
      : [];
  });

  const evidence: Record<string, unknown> = {
    checkedAtUtc: new Date().toISOString(),
    windowMinutes: 10,
    candidateNativeFcmDevices: candidates.length,
    tokenValuesRecorded: false,
    accountIdentifiersRecorded: false,
    deliveryAttempted: false,
  };

  if (candidates.length === 1) {
    try {
      const messageId = await adminMessaging().send({
        token: candidates[0].token,
        notification: {
          title: 'PUREFLOW push test',
          body: 'Your device is connected to PUREFLOW notifications.',
        },
        android: {
          priority: 'high',
          notification: { channelId: 'pureflow-updates' },
        },
      });
      evidence.deliveryAttempted = true;
      evidence.providerAccepted = true;
      evidence.providerMessageIdRecorded = Boolean(messageId);
      evidence.transport = 'firebase-cloud-messaging';
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : 'provider-error';
      evidence.deliveryAttempted = true;
      evidence.providerAccepted = false;
      evidence.errorCode = code;
    }
  } else {
    evidence.reason = candidates.length === 0 ? 'no-recent-native-fcm-token' : 'ambiguous-recent-device-set';
  }

  writeFileSync(
    resolve(root, 'docs/evidence/android-fcm-test-dispatch.json'),
    `${JSON.stringify(evidence, null, 2)}\n`,
    'utf8',
  );
  console.log(JSON.stringify(evidence));
}

void main();
