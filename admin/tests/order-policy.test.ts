import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { canCustomerCancelOrder, resolveOrderRole } from '../../shared/order-policy';
describe('PUREFLOW role and cancellation policy', () => {
  it('only grants wholesale role to approved dealers', () => {
    assert.equal(resolveOrderRole({ role: 'dealer', dealerStatus: 'approved' }), 'dealer');
    assert.equal(resolveOrderRole({ role: 'dealer', dealerStatus: 'pending' }), 'customer');
    assert.equal(resolveOrderRole({ role: 'admin', dealerStatus: 'approved' }), 'customer');
  });
  it('allows cancellation only before payment on pending checkout orders', () => {
    assert.equal(canCustomerCancelOrder({ status: 'pending_payment', paymentStatus: 'pending' }), true);
    assert.equal(canCustomerCancelOrder({ status: 'confirmed', paymentStatus: 'paid' }), false);
    assert.equal(canCustomerCancelOrder({ status: 'processing', paymentStatus: 'paid' }), false);
    assert.equal(canCustomerCancelOrder({ status: 'pending_payment', paymentStatus: 'paid' }), false);
  });
});
