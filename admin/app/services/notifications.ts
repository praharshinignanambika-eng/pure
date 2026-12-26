import { adminDb, adminMessaging } from './firebase-admin';

export async function sendExpoPush(uid: string, title: string, body: string, data: Record<string, string> = {}) {
  try {
    const user = await adminDb().collection('users').doc(uid).get();
    const token = user.data()?.pushToken;
    if (typeof token !== 'string' || !token) return { sent: false, reason: 'device-token-missing' };
    if (/^(Exponent|Expo)PushToken\[/.test(token)) {
      const response = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { Accept: 'application/json', 'Accept-Encoding': 'gzip, deflate', 'Content-Type': 'application/json' }, body: JSON.stringify({ to: token, title, body, data, channelId: 'pureflow-updates', priority: 'default' }), cache: 'no-store' });
      if (!response.ok) { console.error('Expo push request failed.', response.status); return { sent: false, reason: 'provider-error' }; }
      const result = await response.json() as { data?: { status?: string; message?: string } };
      return { sent: result.data?.status === 'ok', transport: 'expo', reason: result.data?.status === 'ok' ? undefined : result.data?.message || 'provider-error' };
    }
    const messageId = await adminMessaging().send({
      token,
      notification: { title, body },
      data,
      android: { priority: 'high', notification: { channelId: 'pureflow-updates' } },
    });
    return { sent: Boolean(messageId), transport: 'firebase-cloud-messaging' };
  } catch (error) {
    const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : 'provider-error';
    console.error('Push dispatch failed.', code);
    return { sent: false, reason: code === 'messaging/registration-token-not-registered' ? 'device-token-invalid' : 'provider-error' };
  }
}

export async function sendEmail(to: string | undefined, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!to || !key || !from) return { sent: false, reason: 'email-provider-not-configured' };
  try {
    const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html }), cache: 'no-store' });
    if (!response.ok) { console.error('Resend email request failed.', response.status); return { sent: false, reason: 'provider-error' }; }
    return { sent: true };
  } catch (error) { console.error('Resend email send failed.', error); return { sent: false, reason: 'provider-error' }; }
}

export async function sendTextBeeSms(to: string | undefined, message: string, idempotencyKey: string) {
  const apiKey = process.env.TEXTBEE_API_KEY;
  if (!to) return { accepted: false, reason: 'phone-number-missing' };
  if (!apiKey) return { accepted: false, reason: 'sms-provider-not-configured' };

  const recipient = to.replace(/[\s()-]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(recipient)) return { accepted: false, reason: 'phone-number-invalid' };
  if (!message.trim() || !idempotencyKey.trim()) return { accepted: false, reason: 'sms-request-invalid' };

  try {
    const response = await fetch('https://api.textbee.dev/api/v1/gateway/send-sms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        recipients: [recipient],
        message,
        ...(process.env.TEXTBEE_DEVICE_ID ? { deviceId: process.env.TEXTBEE_DEVICE_ID } : {}),
      }),
      cache: 'no-store',
    });
    if (!response.ok) {
      console.error('TextBee SMS request failed.', response.status);
      return { accepted: false, reason: 'provider-error' };
    }
    return { accepted: true, delivery: 'pending-provider-device' };
  } catch {
    console.error('TextBee SMS request failed before a response was received.');
    return { accepted: false, reason: 'provider-error' };
  }
}
