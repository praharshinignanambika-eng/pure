import { loadEnvConfig } from '@next/env';
import { GoogleAuth } from 'google-auth-library';

async function main() {
  loadEnvConfig(process.cwd());
  const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '') as {
    project_id: string;
    client_email: string;
  };
  const auth = new GoogleAuth({
    credentials: JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? ''),
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();
  const { data } = await client.request<{ bindings?: Array<{ role?: string; members?: string[] }> }>({
    url: `https://cloudresourcemanager.googleapis.com/v1/projects/${account.project_id}:getIamPolicy`,
    method: 'POST',
    data: { options: { requestedPolicyVersion: 3 } },
  });
  const principal = `serviceAccount:${account.client_email}`;
  const roles = (data.bindings ?? [])
    .filter((binding) => binding.members?.includes(principal))
    .map((binding) => binding.role ?? '')
    .filter(Boolean)
    .sort();
  console.log(JSON.stringify({
    checkedAtUtc: new Date().toISOString(),
    projectId: account.project_id,
    serviceAccountIdentityRecorded: false,
    iamPolicyRead: true,
    rolesBoundToFirebaseAdminCredential: roles,
    hasCloudMessagingAdmin: roles.includes('roles/firebasecloudmessaging.admin'),
    hasEditor: roles.includes('roles/editor'),
    hasOwner: roles.includes('roles/owner'),
  }));
}

void main().catch((error: unknown) => {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String(error.code)
    : 'unclassified';
  console.log(JSON.stringify({ checkedAtUtc: new Date().toISOString(), iamPolicyRead: false, errorCode: code }));
  process.exitCode = 1;
});
