import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyRazorpaySignature } from '../app/services/payment-verification';

describe('Razorpay signature verification', () => {
  const orderId = 'order_test_123', paymentId = 'pay_test_456', secret = 'test_secret_only';
  it('accepts a correct HMAC-SHA256 signature', () => {
    const signature = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    assert.equal(verifyRazorpaySignature(orderId, paymentId, signature, secret), true);
  });
  it('rejects modified, malformed and empty signatures', () => {
    const signature = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    assert.equal(verifyRazorpaySignature(orderId, paymentId, `${signature.slice(0, -1)}0`, secret), false);
    assert.equal(verifyRazorpaySignature(orderId, paymentId, 'not-a-signature', secret), false);
    assert.equal(verifyRazorpaySignature(orderId, paymentId, '', secret), false);
  });
});
