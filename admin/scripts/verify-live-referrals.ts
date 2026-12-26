import { loadEnvConfig } from '@next/env';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { referralCodeForUid } from '../app/services/referrals';

loadEnvConfig(process.cwd());
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const rawAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!projectId || !apiKey || !rawAccount) throw new Error('Local Firebase integration configuration is incomplete.');
const account = JSON.parse(rawAccount) as { project_id: string; client_email: string; private_key: string };
const app = getApps()[0] ?? initializeApp({ credential: cert({
  projectId: account.project_id,
  clientEmail: account.client_email,
  privateKey: account.private_key.replace(/\\n/g, '\n'),
}) });
const auth = getAuth(app);
const db = getFirestore(app);
const baseUrl = process.env.PUREFLOW_LIVE_ADMIN_URL ?? 'https://pureflow-admin-six.vercel.app';
const password = randomBytes(32).toString('base64url');
const suffix = `${Date.now()}_${randomBytes(4).toString('hex')}`;
const referrerEmail = `pureflow.referrer.${suffix}@invalid.example`;
const refereeEmail = `pureflow.referee.${suffix}@invalid.example`;
const createdUids: string[] = [];
let code: string | undefined;
let refereeUid: string | undefined;

async function createAndSignIn(email: string) {
  const user = await auth.createUser({ email, password, emailVerified: false, displayName: 'PUREFLOW referral integration test' });
  createdUids.push(user.uid);
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }), cache: 'no-store',
  });
  const result = await response.json() as { idToken?: string };
  if (!response.ok || !result.idToken) throw new Error(`Firebase test sign-in failed (${response.status}).`);
  return { uid: user.uid, token: result.idToken };
}

async function api(path: string, method: 'GET' | 'POST', token?: string, body?: unknown) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), cache: 'no-store',
  });
}

async function main() {
  let verified = false;
  let cleanupComplete = true;
  try {
    const referrer = await createAndSignIn(referrerEmail);
    const referee = await createAndSignIn(refereeEmail);
    refereeUid = referee.uid;
    const codeResponse = await api('/api/referrals', 'GET', referrer.token);
    const codePayload = await codeResponse.json() as { code?: string; referralCount?: number; error?: string };
    if (!codeResponse.ok || !codePayload.code || codePayload.code !== referralCodeForUid(referrer.uid)) throw new Error('Referral code generation failed.');
    code = codePayload.code;

    const apply = await api('/api/referrals', 'POST', referee.token, { code: code.toLowerCase() });
    const applyResult = await apply.json() as { applied?: boolean; reused?: boolean };
    if (!apply.ok || applyResult.applied !== true || applyResult.reused !== false) throw new Error('Referral application failed.');
    const duplicate = await api('/api/referrals', 'POST', referee.token, { code });
    const duplicateResult = await duplicate.json() as { applied?: boolean; reused?: boolean };
    if (!duplicate.ok || duplicateResult.reused !== true) throw new Error('Referral idempotency failed.');
    const selfUse = await api('/api/referrals', 'POST', referrer.token, { code });
    if (selfUse.status !== 400) throw new Error(`Self-referral validation failed (${selfUse.status}).`);
    const anonymous = await api('/api/referrals', 'GET');
    if (anonymous.status !== 401) throw new Error(`Unauthenticated referral access was not denied (${anonymous.status}).`);
    const invalidToken = await api('/api/referrals', 'GET', 'not-a-valid-firebase-token');
    if (invalidToken.status !== 401) throw new Error(`Invalid Firebase token was not denied (${invalidToken.status}).`);

    const [referral, codeDocument] = await Promise.all([
      db.collection('referrals').doc(referee.uid).get(),
      db.collection('referralCodes').doc(code).get(),
    ]);
    if (!referral.exists || referral.data()?.referrerUid !== referrer.uid || codeDocument.data()?.referralCount !== 1) {
      throw new Error('Referral tracking did not persist exactly one linked registration.');
    }
    verified = true;
  } finally {
    if (refereeUid) await db.collection('referrals').doc(refereeUid).delete().catch(() => { cleanupComplete = false; });
    if (code) await db.collection('referralCodes').doc(code).delete().catch(() => { cleanupComplete = false; });
    await Promise.all(createdUids.map(async (uid) => {
      await db.collection('users').doc(uid).delete().catch(() => { cleanupComplete = false; });
      await auth.deleteUser(uid).catch(() => { cleanupComplete = false; });
    }));
  }
  if (!verified || !cleanupComplete) throw new Error('Referral verification or test-data cleanup did not complete.');
  const evidence = {
    checkedAtUtc: new Date().toISOString(),
    liveApi: baseUrl,
    codeGeneration: 'verified',
    referralApplication: 'verified',
    duplicateSubmission: 'idempotent',
    selfReferral: 'rejected',
    unauthenticatedRequest: '401',
    invalidToken: '401',
    firestoreTracking: 'verified exactly once',
    temporaryTestDataCleanup: 'verified',
  };
  writeFileSync(resolve(process.cwd(), '..', 'docs/evidence/live-referral-verification.json'), `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(evidence));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Live referral verification failed.');
  process.exitCode = 1;
});
