import { loadEnvConfig } from '@next/env';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

loadEnvConfig(process.cwd());
const root = resolve(process.cwd(), '..');
const google = JSON.parse(readFileSync(resolve(root, 'mobile/google-services.json'), 'utf8')) as {
  project_info?: { project_id?: string; project_number?: string };
  client?: Array<{ client_info?: { android_client_info?: { package_name?: string } } }>;
};
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON) as { project_id?: string; client_email?: string }
  : undefined;
const configuredProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const googleProjectId = google.project_info?.project_id;
const evidence = {
  checkedAtUtc: new Date().toISOString(),
  androidPackageMatches: google.client?.some((client) =>
    client.client_info?.android_client_info?.package_name === 'com.pureflow.watercare',
  ) ?? false,
  androidConfigMatchesExpectedFirebaseProject: googleProjectId === 'pureflow-982c2',
  publicFirebaseProjectMatchesAndroidConfig: Boolean(configuredProjectId && configuredProjectId === googleProjectId),
  adminServiceAccountProjectMatchesAndroidConfig: Boolean(serviceAccount?.project_id && serviceAccount.project_id === googleProjectId),
  adminServiceAccountEmailDomainMatchesProject: Boolean(serviceAccount?.client_email && googleProjectId && serviceAccount.client_email.endsWith(`@${googleProjectId}.iam.gserviceaccount.com`)),
  projectIdsRecorded: false,
  accountEmailRecorded: false,
};
writeFileSync(resolve(root, 'docs/evidence/firebase-fcm-project-alignment.json'), `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(evidence));
