import { loadEnvConfig } from '@next/env';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { createHash, randomBytes } from 'node:crypto';

loadEnvConfig(process.cwd());

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!projectId || !apiKey || !serviceAccountJson) throw new Error('Firebase test configuration is incomplete.');

const account = JSON.parse(serviceAccountJson) as { project_id: string; client_email: string; private_key: string };
const app = getApps()[0] ?? initializeApp({
  credential: cert({
    projectId: account.project_id,
    clientEmail: account.client_email,
    privateKey: account.private_key.replace(/\\n/g, '\n'),
  }),
});
const db = getFirestore(app);
const baseUrl = process.env.PUREFLOW_LIVE_ADMIN_URL ?? 'https://pureflow-admin-six.vercel.app';
const email = `pureflow.livecheck.${Date.now()}@example.invalid`;
const password = randomBytes(32).toString('base64url');
let idToken: string | undefined;
let uid: string | undefined;
let adminTestUid: string | undefined;
let serviceBookingId: string | undefined;
let serviceSessionId: string | undefined;

async function postJson(url: string, body: unknown, token?: string) {
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
}

async function main() {
try {
  const signUp = await postJson(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
    email,
    password,
    returnSecureToken: true,
  });
  const authResult = await signUp.json() as { localId?: string; idToken?: string; error?: { message?: string } };
  if (!signUp.ok || !authResult.localId || !authResult.idToken) throw new Error(`Firebase Auth sign-up failed (${signUp.status}).`);
  uid = authResult.localId;
  idToken = authResult.idToken;
  await db.collection('users').doc(uid).set({ uid, email, displayName: 'Integration check', phone: '', role: 'customer', createdAt: new Date().toISOString() });

  const customerResponse = await fetch(`${baseUrl}/api/catalog`, { headers: { authorization: `Bearer ${idToken}` }, cache: 'no-store' });
  const customer = await customerResponse.json() as { role?: string; products?: Array<{ id: string; price?: number; unitPrice?: number; dealerPrice?: number }> };
  if (!customerResponse.ok || customer.role !== 'customer' || !customer.products?.length || customer.products[0].dealerPrice !== undefined) {
    throw new Error('Live customer catalog authorization or retail-price isolation failed.');
  }
  console.log(`LIVE customer auth and catalog passed (${customer.products.length} products, no dealer price fields).`);

  const serviceIdempotencyKey = `live_${Date.now()}_${randomBytes(5).toString('hex')}`;
  serviceSessionId = createHash('sha256').update(`${uid}:${serviceIdempotencyKey}`).digest('hex');
  const serviceRequest = {
    productName: 'PUREFLOW integration-test purifier',
    serviceType: 'Routine maintenance',
    problem: 'Automated live service-booking verification.',
    preferredDate: new Date().toISOString().slice(0, 10),
    address: 'Integration test address, Chennai, 600015',
    idempotencyKey: serviceIdempotencyKey,
  };
  const serviceResponse = await postJson(`${baseUrl}/api/service/bookings`, serviceRequest, idToken);
  const serviceResult = await serviceResponse.json() as { bookingId?: string; reused?: boolean };
  if (!serviceResponse.ok || !serviceResult.bookingId || serviceResult.reused) throw new Error(`Live service booking failed (HTTP ${serviceResponse.status}).`);
  serviceBookingId = serviceResult.bookingId;
  const persistedBooking = await db.collection('serviceBookings').doc(serviceBookingId).get();
  if (!persistedBooking.exists || persistedBooking.data()?.uid !== uid || persistedBooking.data()?.status !== 'requested') throw new Error('Live service booking was not persisted with expected ownership/status.');
  const duplicateServiceResponse = await postJson(`${baseUrl}/api/service/bookings`, serviceRequest, idToken);
  const duplicateService = await duplicateServiceResponse.json() as { bookingId?: string; reused?: boolean };
  if (!duplicateServiceResponse.ok || duplicateService.bookingId !== serviceBookingId || !duplicateService.reused) throw new Error('Service-booking idempotency did not prevent a duplicate.');
  console.log('LIVE service booking persistence and duplicate prevention passed.');

  const dealerPricing = await db.collection('dealerPricing').doc(customer.products[0].id).get();
  const dealerPrice = Number(dealerPricing.data()?.dealerPrice);
  await db.collection('users').doc(uid).update({ role: 'dealer', dealerStatus: 'approved' });
  const dealerResponse = await fetch(`${baseUrl}/api/catalog`, { headers: { authorization: `Bearer ${idToken}` }, cache: 'no-store' });
  const dealer = await dealerResponse.json() as { role?: string; products?: Array<{ id: string; price?: number; unitPrice?: number }> };
  if (!dealerResponse.ok || dealer.role !== 'dealer' || !dealer.products?.length || !dealerPrice || Number(dealer.products[0].unitPrice) !== dealerPrice) {
    throw new Error('Live approved-dealer pricing authorization failed.');
  }
  console.log('LIVE approved-dealer token and wholesale pricing passed.');

  const adminAttempt = await postJson(`${baseUrl}/api/admin/products`, {}, idToken);
  if (adminAttempt.status !== 403) throw new Error(`Dealer was not denied admin product access (HTTP ${adminAttempt.status}).`);
  console.log('LIVE dealer-to-admin privilege boundary passed (HTTP 403).');

  const auth = getAuth(app);
  const adminEmail = `pureflow.admincheck.${Date.now()}@example.invalid`;
  const adminPassword = randomBytes(32).toString('base64url');
  const adminUser = await auth.createUser({ email: adminEmail, password: adminPassword });
  adminTestUid = adminUser.uid;
  await auth.setCustomUserClaims(adminUser.uid, { admin: true });
  const adminSignIn = await postJson(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, {
    email: adminEmail,
    password: adminPassword,
    returnSecureToken: true,
  });
  const adminAuthResult = await adminSignIn.json() as { idToken?: string };
  if (!adminSignIn.ok || !adminAuthResult.idToken) throw new Error('Firebase Admin test account sign-in failed.');
  const adminAttemptWithClaim = await postJson(`${baseUrl}/api/admin/products`, {}, adminAuthResult.idToken);
  if (adminAttemptWithClaim.status !== 400) throw new Error(`Admin custom claim was not accepted by the live API (HTTP ${adminAttemptWithClaim.status}).`);
  console.log('LIVE Firebase admin custom-claim verification passed (authorized request reached validation).');
} finally {
  if (uid) await db.collection('users').doc(uid).delete().catch(() => undefined);
  if (serviceBookingId) {
    await db.collection('serviceBookings').doc(serviceBookingId).delete().catch(() => undefined);
    await db.collection('notifications').doc(`service-${serviceBookingId}-requested`).delete().catch(() => undefined);
  }
  if (serviceSessionId) await db.collection('serviceBookingSessions').doc(serviceSessionId).delete().catch(() => undefined);
  if (adminTestUid) await getAuth(app).deleteUser(adminTestUid).catch(() => undefined);
  if (idToken) {
    await postJson(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${apiKey}`, { idToken }).catch(() => undefined);
  }
}
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Live Firebase integration test failed.');
  process.exitCode = 1;
});
