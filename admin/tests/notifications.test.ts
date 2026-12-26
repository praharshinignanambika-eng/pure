import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { sendTextBeeSms } from '../app/services/notifications';

const previousApiKey = process.env.TEXTBEE_API_KEY;
const previousDeviceId = process.env.TEXTBEE_DEVICE_ID;
const previousFetch = globalThis.fetch;

afterEach(() => {
  if (previousApiKey === undefined) delete process.env.TEXTBEE_API_KEY;
  else process.env.TEXTBEE_API_KEY = previousApiKey;
  if (previousDeviceId === undefined) delete process.env.TEXTBEE_DEVICE_ID;
  else process.env.TEXTBEE_DEVICE_ID = previousDeviceId;
  globalThis.fetch = previousFetch;
});

test('TextBee returns a configuration result when the recipient or key is missing', async () => {
  delete process.env.TEXTBEE_API_KEY;
  assert.deepEqual(await sendTextBeeSms(undefined, 'Order confirmed', 'pureflow-order-confirmed'), {
    accepted: false,
    reason: 'phone-number-missing',
  });
  assert.deepEqual(await sendTextBeeSms('+919876543210', 'Order confirmed', 'pureflow-order-confirmed'), {
    accepted: false,
    reason: 'sms-provider-not-configured',
  });
});

test('TextBee rejects invalid numbers without contacting the provider', async () => {
  process.env.TEXTBEE_API_KEY = 'test-only-key';
  let requests = 0;
  globalThis.fetch = async () => {
    requests += 1;
    return new Response('{}', { status: 200 });
  };
  const result = await sendTextBeeSms('9876543210', 'Order confirmed', 'pureflow-order-confirmed');
  assert.deepEqual(result, { accepted: false, reason: 'phone-number-invalid' });
  assert.equal(requests, 0);
});

test('TextBee sends an idempotent server-side request and reports acceptance, not delivery', async () => {
  process.env.TEXTBEE_API_KEY = 'test-only-key';
  process.env.TEXTBEE_DEVICE_ID = 'device-test';
  let observed: { url?: string; headers?: Headers; body?: Record<string, unknown> } = {};
  globalThis.fetch = async (input, init) => {
    observed = {
      url: String(input),
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    };
    return new Response(JSON.stringify({ data: { smsBatchId: 'batch-test' } }), { status: 200 });
  };
  const result = await sendTextBeeSms('+91 (98765) 43210', 'PUREFLOW order A-1 confirmed.', 'pureflow-A-1-confirmed');
  assert.deepEqual(result, { accepted: true, delivery: 'pending-provider-device' });
  assert.equal(observed.url, 'https://api.textbee.dev/api/v1/gateway/send-sms');
  assert.equal(observed.headers?.get('x-api-key'), 'test-only-key');
  assert.equal(observed.headers?.get('Idempotency-Key'), 'pureflow-A-1-confirmed');
  assert.deepEqual(observed.body, {
    recipients: ['+919876543210'],
    message: 'PUREFLOW order A-1 confirmed.',
    deviceId: 'device-test',
  });
});

test('TextBee does not expose provider error bodies in its result or logs', async () => {
  process.env.TEXTBEE_API_KEY = 'test-only-key';
  globalThis.fetch = async () => new Response('private provider payload', { status: 429 });
  const result = await sendTextBeeSms('+919876543210', 'Order confirmed', 'pureflow-order-confirmed');
  assert.deepEqual(result, { accepted: false, reason: 'provider-error' });
});
