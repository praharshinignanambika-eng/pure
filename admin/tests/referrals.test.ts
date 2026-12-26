import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { normalizeReferralCode, referralCodeForUid } from '../app/services/referrals';

test('referral codes are stable, uppercase and unique for different user IDs', () => {
  const first = referralCodeForUid('customer-1');
  assert.equal(first, referralCodeForUid('customer-1'));
  assert.match(first, /^PURE[A-F0-9]{10}$/);
  assert.notEqual(first, referralCodeForUid('customer-2'));
});

test('referral code normalization accepts whitespace and case, and rejects malformed input', () => {
  assert.equal(normalizeReferralCode('  pureabcdef1234  '), 'PUREABCDEF1234');
  assert.equal(normalizeReferralCode('PUREABCDEF123'), null);
  assert.equal(normalizeReferralCode('PUREABCDEF123G'), null);
  assert.equal(normalizeReferralCode(null), null);
});
