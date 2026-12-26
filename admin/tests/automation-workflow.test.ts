import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const workflowPath = resolve(process.cwd(), '../automation/pureflow-instagram-daily.json');
const errorPath = resolve(process.cwd(), '../automation/pureflow-instagram-error-handler.json');
const routePath = resolve(process.cwd(), 'app/api/automation/claim/route.ts');

test('Instagram workflow has a daily, idempotent product-to-publishing pipeline', () => {
  const workflow = JSON.parse(readFileSync(workflowPath, 'utf8')) as {
    active: boolean; settings: Record<string, unknown>; nodes: { name: string; type: string; parameters?: Record<string, unknown>; retryOnFail?: boolean }[];
    connections: Record<string, unknown>;
  };
  const names = workflow.nodes.map((node) => node.name);
  assert.equal(workflow.settings.timezone, 'Asia/Kolkata');
  assert.equal(workflow.settings.errorWorkflow, 'Vf4tRvFsKlGdK3Nl');
  assert.equal(workflow.active, false, 'Export remains inactive until provider configuration is approved');
  for (const required of [
    'Daily 09:00 IST',
    'Claim daily product slot',
    'Generate factual caption and hashtags',
    'Restore reference binary for AI image',
    'Generate product-specific AI image',
    'Upload AI image to public Vercel Blob',
    'Record generated content in Firestore',
    'Create Instagram image container',
    'Publish Instagram post',
    'Record confirmed Instagram publication',
  ]) assert.ok(names.includes(required), `Missing workflow node: ${required}`);
  assert.equal(Object.keys(workflow.connections).length, workflow.nodes.length - 2);
  const schedule = workflow.nodes.find((node) => node.name === 'Daily 09:00 IST');
  assert.match(JSON.stringify(schedule?.parameters), /triggerAtHour.*9/);
  assert.match(JSON.stringify(schedule?.parameters), /triggerAtMinute.*0/);
  const claim = workflow.nodes.find((node) => node.name === 'Claim daily product slot');
  assert.equal(claim?.retryOnFail, true);
  const image = workflow.nodes.find((node) => node.name === 'Generate product-specific AI image');
  assert.match(String(image?.parameters?.url), /127\.0\.0\.1:8787\/generate/);
  assert.match(JSON.stringify(image?.parameters?.bodyParameters), /formBinaryData/);
  const restoreReference = workflow.nodes.find((node) => node.name === 'Restore reference binary for AI image');
  assert.match(String(restoreReference?.parameters?.jsCode), /Download product reference/);
  assert.match(String(restoreReference?.parameters?.jsCode), /binary:\s*\{\s*data:\s*reference\.binary\.data\s*\}/);
  const upload = workflow.nodes.find((node) => node.name === 'Upload AI image to public Vercel Blob');
  assert.match(String(upload?.parameters?.url), /\/api\/automation\/image$/);
  const publish = workflow.nodes.find((node) => node.name === 'Publish Instagram post');
  assert.match(String(publish?.parameters?.url), /graph\.facebook\.com/);
  assert.match(String(publish?.parameters?.url), /META_INSTAGRAM_GRAPH_VERSION/);
  assert.match(JSON.stringify(publish?.parameters), /META_INSTAGRAM_ACCESS_TOKEN/);
  const create = workflow.nodes.find((node) => node.name === 'Create Instagram image container');
  assert.match(String(create?.parameters?.url), /graph\.facebook\.com/);
  assert.match(JSON.stringify(create?.parameters?.bodyParameters), /is_ai_generated/);
  const claimRoute = readFileSync(routePath, 'utf8');
  assert.match(claimRoute, /runTransaction/);
  assert.match(claimRoute, /status === 'published'/);
  assert.match(claimRoute, /isStaleAutomationReservation/);
  assert.match(claimRoute, /canRecoverGeneratedAutomationRun/);
});

test('automation error handler records through the protected Firestore API', () => {
  const errorWorkflow = JSON.parse(readFileSync(errorPath, 'utf8')) as { nodes: { name: string; type: string; parameters?: Record<string, unknown> }[] };
  assert.ok(errorWorkflow.nodes.some((node) => node.type === 'n8n-nodes-base.errorTrigger'));
  const logNode = errorWorkflow.nodes.find((node) => node.name === 'Record protected error event');
  assert.match(String(logNode?.parameters?.url), /\/api\/automation\/error$/);
  assert.equal(errorWorkflow.nodes.some((node) => node.type === 'n8n-nodes-base.googleSheets'), false);
});

