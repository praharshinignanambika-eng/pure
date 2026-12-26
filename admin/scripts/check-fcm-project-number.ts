import { loadEnvConfig } from '@next/env';
import { GoogleAuth } from 'google-auth-library';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

loadEnvConfig(process.cwd());

async function main() {
  const root = resolve(process.cwd(), '..');
  const android = JSON.parse(readFileSync(resolve(root, 'mobile/google-services.json'), 'utf8')) as {
    project_info?: { project_id?: string; project_number?: string };
  };
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '{}') as {
    client_email?: string;
    private_key?: string;
    project_id?: string;
  };
  if (!projectId || !account.client_email || !account.private_key) {
    throw new Error('Required Firebase project or server credential is not configured.');
  }
  const auth = new GoogleAuth({
    credentials: {
      client_email: account.client_email,
      private_key: account.private_key.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();
  const response = await client.request<{ projectNumber?: string }>(
    { url: `https://cloudresourcemanager.googleapis.com/v1/projects/${projectId}` },
  );
  const cloudNumber = response.data.projectNumber;
  const androidNumber = android.project_info?.project_number;
  const evidence = {
    checkedAtUtc: new Date().toISOString(),
    projectNumberReadSucceeded: response.status === 200,
    androidFirebaseProjectMatchesServerProject: android.project_info?.project_id === projectId,
    androidSenderIdMatchesCloudProjectNumber: Boolean(androidNumber && cloudNumber && androidNumber === cloudNumber),
    firebaseAdminCredentialProjectMatchesCloudProject: account.project_id === projectId,
    valuesRecorded: false,
  };
  writeFileSync(resolve(root, 'docs/evidence/firebase-fcm-project-number-alignment.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify(evidence));
}

main().catch((error: unknown) => {
  const status = typeof error === 'object' && error !== null && 'response' in error
    ? Number((error as { response?: { status?: number } }).response?.status ?? 0)
    : 0;
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code ?? 'provider-error')
    : 'provider-error';
  const root = resolve(process.cwd(), '..');
  const evidence = {
    checkedAtUtc: new Date().toISOString(),
    projectNumberReadSucceeded: false,
    httpStatus: status || null,
    errorCode: code,
    valuesRecorded: false,
  };
  writeFileSync(resolve(root, 'docs/evidence/firebase-fcm-project-number-alignment.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify(evidence));
  process.exitCode = 1;
});
