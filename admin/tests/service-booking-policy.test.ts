import assert from 'node:assert/strict';
import test from 'node:test';
import { validateServiceBooking } from '../../shared/service-booking-policy';

const valid = {
  productName: 'PUREFLOW RO Max 8L',
  serviceType: 'Routine maintenance',
  problem: 'Schedule a routine filter and purifier inspection.',
  preferredDate: '2027-01-14',
  address: '12 Lake Road, Chennai 600042',
  idempotencyKey: 'svc_1736812800000_a8f3d0',
};

test('service booking validation accepts and normalizes a valid request', () => {
  const result = validateServiceBooking({ ...valid, productName: '  PUREFLOW RO Max 8L  ' });
  assert.equal(result?.productName, 'PUREFLOW RO Max 8L');
  assert.equal(result?.serviceType, 'Routine maintenance');
});

test('service booking validation rejects missing and oversized request fields', () => {
  assert.equal(validateServiceBooking(null), null);
  assert.equal(validateServiceBooking({ ...valid, problem: '' }), null);
  assert.equal(validateServiceBooking({ ...valid, address: 'short' }), null);
  assert.equal(validateServiceBooking({ ...valid, productName: 'x'.repeat(121) }), null);
});

test('service booking validation rejects unsupported service types and malformed dates', () => {
  assert.equal(validateServiceBooking({ ...valid, serviceType: 'Unlisted service' }), null);
  assert.equal(validateServiceBooking({ ...valid, preferredDate: '14/01/2027' }), null);
  assert.equal(validateServiceBooking({ ...valid, preferredDate: '2027-99-99' }), null);
  assert.equal(validateServiceBooking({ ...valid, preferredDate: '2027-02-31' }), null);
});

test('service booking validation requires a bounded idempotency key', () => {
  assert.equal(validateServiceBooking({ ...valid, idempotencyKey: 'short' }), null);
  assert.equal(validateServiceBooking({ ...valid, idempotencyKey: 'x'.repeat(81) }), null);
});
