import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
async function seed(path: string, value: Record<string, unknown>) { await env.withSecurityRulesDisabled(async context => { await context.firestore().doc(path).set(value); }); }

let env: RulesTestEnvironment;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'pureflow-rules-test',
    firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync(join(__dirname, '../firestore.rules'), 'utf8') },
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

describe('PUREFLOW Firestore authorization rules', () => {
  it('blocks self-promotion and client order/payment writes', async () => {
    const customer = env.authenticatedContext('customer-1').firestore();
    await assertFails(setDoc(doc(customer, 'users/customer-1'), { uid: 'customer-1', email: 'a@example.test', role: 'dealer', dealerStatus: 'approved' }));
    await assertFails(setDoc(doc(customer, 'orders/order-1'), { uid: 'customer-1', total: 1, paymentStatus: 'paid' }));
    await assertFails(updateDoc(doc(customer, 'orders/order-1'), { paymentStatus: 'paid' }));
  });

  it('allows customer push-token updates without granting role changes', async () => {
    await seed('users/customer-push', { uid: 'customer-push', role: 'customer', email: 'push@example.test' });
    const customer = env.authenticatedContext('customer-push').firestore();
    await assertSucceeds(updateDoc(doc(customer, 'users/customer-push'), { pushToken: 'ExponentPushToken[test]', pushTokenUpdatedAt: new Date() }));
    await assertSucceeds(updateDoc(doc(customer, 'users/customer-push'), { phone: '+919876543210' }));
    await assertFails(updateDoc(doc(customer, 'users/customer-push'), { isAdmin: true }));
    await assertFails(updateDoc(doc(customer, 'users/customer-push'), { role: 'dealer', dealerStatus: 'approved' }));
  });

  it('requires a phone number when creating a customer profile', async () => {
    const customer = env.authenticatedContext('customer-new').firestore();
    await assertSucceeds(setDoc(doc(customer, 'users/customer-new'), { uid: 'customer-new', email: 'new@example.test', displayName: 'New Customer', phone: '+919876543210', role: 'customer', createdAt: new Date() }));
    await assertFails(setDoc(doc(customer, 'users/customer-no-phone'), { uid: 'customer-no-phone', email: 'no-phone@example.test', displayName: 'No Phone', role: 'customer', createdAt: new Date() }));
  });

  it('isolates dealer pricing from retail customers and allows approved dealers', async () => {
    await seed('users/dealer-1', { uid: 'dealer-1', role: 'dealer', dealerStatus: 'approved' });
    await seed('dealerPricing/product-1', { productId: 'product-1', dealerPrice: 100 });
    const customer = env.authenticatedContext('customer-2').firestore();
    const dealer = env.authenticatedContext('dealer-1').firestore();
    await assertFails(getDoc(doc(customer, 'dealerPricing/product-1')));
    await assertSucceeds(getDoc(doc(dealer, 'dealerPricing/product-1')));
  });

  it('scopes order reads and service creation to the signed-in owner', async () => {
    await seed('orders/order-owner', { uid: 'customer-3', paymentStatus: 'pending' });
    const owner = env.authenticatedContext('customer-3').firestore();
    const other = env.authenticatedContext('customer-4').firestore();
    await assertSucceeds(getDoc(doc(owner, 'orders/order-owner')));
    await assertFails(getDoc(doc(other, 'orders/order-owner')));
    await assertSucceeds(setDoc(doc(owner, 'serviceBookings/service-1'), { uid: 'customer-3', status: 'requested' }));
    await assertFails(setDoc(doc(other, 'serviceBookings/service-2'), { uid: 'customer-3', status: 'requested' }));
  });

  it('allows customers to update notification read state only', async () => {
    await seed('notifications/n-1', { uid: 'customer-5', read: false });
    const customer = env.authenticatedContext('customer-5').firestore();
    await assertSucceeds(updateDoc(doc(customer, 'notifications/n-1'), { read: true }));
    await assertFails(updateDoc(doc(customer, 'notifications/n-1'), { uid: 'attacker' }));
  });
});
