import { loadEnvConfig } from '@next/env';
import { GoogleAuth } from 'google-auth-library';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

loadEnvConfig(process.cwd());

async function main() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!projectId || !raw) throw new Error('Firebase project or server credential is not configured.');

  const account = JSON.parse(raw) as { client_email?: string; private_key?: string };
  if (!account.client_email || !account.private_key) throw new Error('Firebase service credential is incomplete.');
  const auth = new GoogleAuth({
    credentials: {
      client_email: account.client_email,
      private_key: account.private_key.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();
  const response = await client.request<{ state?: string }>(
    { url: `https://serviceusage.googleapis.com/v1/projects/${projectId}/services/fcm.googleapis.com` },
  );
  const result = {
    checkedAtUtc: new Date().toISOString(),
    query: 'Google Service Usage API read of fcm.googleapis.com state',
    httpStatus: response.status,
    state: response.data.state ?? 'not-returned',
    credentialValuesRecorded: false,
  };
  const root = resolve(process.cwd(), '..');
  writeFileSync(resolve(root, 'docs/evidence/firebase-fcm-api-state.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result));
}

main().catch((error: unknown) => {
  const status = typeof error === 'object' && error !== null && 'response' in error
    ? Number((error as { response?: { status?: number } }).response?.status ?? 0)
    : 0;
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code ?? 'provider-error')
    : 'provider-error';
  const result = {
    checkedAtUtc: new Date().toISOString(),
    query: 'Google Service Usage API read of fcm.googleapis.com state',
    httpStatus: status || null,
    errorCode: code,
    credentialValuesRecorded: false,
  };
  writeFileSync(resolve(process.cwd(), '..', 'docs/evidence/firebase-fcm-api-state.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result));
  process.exitCode = 1;
});
