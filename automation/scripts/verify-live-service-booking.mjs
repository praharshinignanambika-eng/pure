import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const envPath = new URL('../../admin/.env.local', import.meta.url);
const envText = await fs.readFile(envPath, 'utf8');
function readEnv(name) {
  const line = envText.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`Required local environment value ${name} is unavailable.`);
  const raw = line.slice(name.length + 1).trim();
  return raw.startsWith('"') ? JSON.parse(raw) : raw;
}

const apiKey = readEnv('NEXT_PUBLIC_FIREBASE_API_KEY');
const projectId = readEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID');
const serviceAccount = JSON.parse(readEnv('FIREBASE_SERVICE_ACCOUNT_JSON'));
const marker = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
const email = `pureflow.acceptance.${marker}@invalid.example`;
let password = crypto.randomBytes(30).toString('base64url');
let bearerToken = null;
const idempotencyKey = `pf_live_${marker}`;
const preferredDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
let app;

try {
  const authResponse = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  if (!authResponse.ok) throw new Error(`Firebase test-account creation returned HTTP ${authResponse.status}.`);
  const auth = await authResponse.json();
  if (!auth.idToken || !auth.localId) throw new Error('Firebase did not return a usable test session.');
  bearerToken = auth.idToken;

  const bookingBody = {
    productName: 'HomeFlow UF Classic', serviceType: 'Routine maintenance',
    problem: 'Live service booking acceptance test.', preferredDate,
    address: 'PUREFLOW automated acceptance test, Pune, India', idempotencyKey,
  };
  const requestBooking = () => fetch('https://pureflow-admin-six.vercel.app/api/service/bookings', {
    method: 'POST',
    headers: { authorization: `Bearer ${bearerToken}`, 'content-type': 'application/json' },
    body: JSON.stringify(bookingBody),
  });
  const firstResponse = await requestBooking();
  const first = await firstResponse.json();
  if (!firstResponse.ok || typeof first.bookingId !== 'string') throw new Error(`Live service booking returned HTTP ${firstResponse.status}.`);
  const retryResponse = await requestBooking();
  const retry = await retryResponse.json();
  if (!retryResponse.ok || retry.bookingId !== first.bookingId || retry.reused !== true) throw new Error('Service-booking idempotency verification failed.');

  app = getApps()[0] || initializeApp({ credential: cert({
    projectId: serviceAccount.project_id,
    clientEmail: serviceAccount.client_email,
    privateKey: serviceAccount.private_key.replace(/\\n/g, '\n'),
  }) });
  const snapshot = await getFirestore(app).collection('serviceBookings').doc(first.bookingId).get();
  const booking = snapshot.data() || {};
  if (!snapshot.exists || booking.uid !== auth.localId || booking.status !== 'requested') throw new Error('The live Firestore booking did not match the created test booking.');

  const delivery = Array.isArray(first.delivery) ? first.delivery : [];
  const evidence = {
    verifiedAtUtc: new Date().toISOString(),
    testType: 'Live non-payment service booking. Test account and booking are clearly identified by this evidence file.',
    projectId,
    customerAuthCreated: true,
    serviceRequestHttpStatus: firstResponse.status,
    bookingId: first.bookingId,
    serviceType: booking.serviceType,
    bookingStatus: booking.status,
    firestoreDocumentVerified: true,
    firestoreCollection: 'serviceBookings',
    secondRequestReusedSameBooking: true,
    notificationDispatchResults: {
      push: delivery[0] ? { sent: delivery[0].sent === true, reason: delivery[0].reason || null } : null,
      email: delivery[1] ? { sent: delivery[1].sent === true, reason: delivery[1].reason || null } : null,
      sms: delivery[2] ? { accepted: delivery[2].accepted === true, reason: delivery[2].reason || null } : null,
    },
    testAccountCreatedInFirebaseAuth: true,
    testAccountIdentityIncludedInEvidence: false,
    temporaryCredentialPersisted: false,
  };
  const evidenceDir = new URL('../../docs/evidence/', import.meta.url);
  await fs.mkdir(evidenceDir, { recursive: true });
  await fs.writeFile(new URL('live-service-booking-smoke.json', evidenceDir), `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(JSON.stringify(evidence));
} finally {
  bearerToken = null;
  password = null;
  if (app) await app.delete().catch(() => {});
}
