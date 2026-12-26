# PUREFLOW implementation plan and current phase

## Completed and verified

1. Preserve existing monorepo and Expo SDK 58. **VERIFIED**
2. Authenticate Firebase, Vercel and EAS CLIs. **VERIFIED**
3. Register Firebase apps, deploy Firestore rules/indexes and seed catalog. **LIVE_VERIFIED**
4. Fix production Firebase token verification and Admin catalog runtime. **LIVE_VERIFIED**
5. Deploy Admin to Vercel and verify public catalog API. **DEPLOYED / LIVE_VERIFIED**
6. Test live customer/dealer/admin authorization and service booking/idempotency. **LIVE_VERIFIED**
7. Configure mobile public Firebase/API environment and rebuild/install release APK. **LIVE_VERIFIED**

## Active remaining sequence

1. Configure Razorpay Test Mode keys in Vercel secrets. Then execute success, failure, cancel and signature-backed Firestore tests.
2. Run a single real customer checkout and verify one matching order ID in Firestore, Admin real-time view and mobile status history. Test cancellation and inventory policy afterward.
3. Complete Admin UI verification for products, dealer decisions, orders and service desk using an authorized Admin sign-in.
4. Configure and verify FCM, email and SMS delivery with authorized devices/recipients and provider credentials.
5. Configure public image hosting and Meta/Instagram publishing credentials. Activate n8n only after a successful safe pipeline test, then verify scheduled execution and an actual publication.
6. Add dedicated Android release signing credentials if the submission requires a production keystore rather than the currently installable debug-signed release APK.
7. Verify GitHub remote, security scan, final acceptance and recording materials.

Keep service credentials in provider-managed secret storage or ignored local env files. Do not add paid services or real-money transactions.
