# PUREFLOW progress

## Latest verified state

- Active project root is `C:\Users\PRAVEEN\OneDrive\Desktop\UI`. The `R:` drive alias maps to this same directory and was used for native builds.
- Firebase CLI, Vercel CLI and Expo EAS CLI sessions are authenticated. Firebase CLI sees the active `pureflow-982c2` project. Vercel project `pureflow-admin` is deployed at [pureflow-admin-six.vercel.app](https://pureflow-admin-six.vercel.app).
- Firebase web and Android app registrations use project `pureflow-982c2`. The real Android `google-services.json` is locally present and ignored by Git. Firestore rules and indexes have been deployed. The deterministic 60-product seed is live.
- Fixed the production catalog API runtime crash by removing the Next.js route dependency on `firebase-admin/auth` and verifying Firebase ID tokens with `jose`. Production `/api/catalog` now returns HTTP 200 with all 60 products.
- A temporary live Firebase integration test verified customer sign-in/token use, retail-only catalog output, approved-dealer wholesale pricing, dealer denial from admin operations, admin custom-claim authorization, service booking persistence and idempotent duplicate prevention. Temporary test users and booking records were deleted.
- Public callers do not receive dealer price fields. Anonymous direct reads of `dealerPricing` are denied with HTTP 403. Unauthenticated admin mutations are denied.
- `mobile/.env.local` is ignored by Git and now provides the live Firebase public settings and Vercel API origin to Expo. Expo config reports SDK 58 and `com.pureflow.watercare`.
- The release APK was rebuilt, signed, installed on emulator `emulator-5554` and launched. Its packaged JS bundle contains the production Firebase project and Admin API origin. No fatal Android or React Native errors were found in the recent log window. Emulator screenshot evidence is in `docs/evidence/android-launch-check.png`.

## New live integration verification — 2026-12-26

- Meta Graph API authorization for `@pureflow486` was verified for `instagram_basic` and `instagram_content_publish`. The token is stored in the ignored `automation/runtime/meta-instagram-access-token.dpapi` file using Windows DPAPI. Its expiry and refresh behavior remain unverified and are not claimed.
- Scheduled n8n execution `16` ran in `trigger` mode without manual execution. It generated the AI product image and caption for `HomeFlow UF Classic`, uploaded the image to public Vercel Blob, created and published the Instagram media, and reached the final Firestore publication record.
- The public Instagram post is [instagram.com/p/DhZ4rzBlVvm](https://www.instagram.com/p/DhZ4rzBlVvm/), with media ID `18066338465647321`. A direct Meta Graph lookup returned the public permalink, caption and publication timestamp. Firestore document `automationPosts/daily-2026-12-26` was independently read from project `pureflow-982c2` and returned status `published` with the same media ID.
- The production n8n workflow is active at 09:00 Asia/Kolkata. The duplicate workflow remains inactive. Live workflow API evidence is in `docs/evidence/n8n-daily-schedule-restored-verified.json`.
- A new live, non-payment service-booking acceptance test created booking `BcfYlVU6UE5NpdnFDhFb`. Firestore persistence and idempotent reuse were verified. Notification dispatch returned `device-token-missing`, `email-provider-not-configured` and `phone-number-missing`. These results are not counted as push, email or SMS delivery.
- The n8n execution analyzer is the authoritative execution evidence. A prior browser API monitor could not decode n8n's stored execution payload, so its summary was replaced with safe SQLite and direct Graph/Firestore verification. The monitor was corrected to use the local analyzer for future scheduled runs.

## Latest checks

- Admin TypeScript, lint and production build passed.
- Admin test suite passed 15/15.
- Live Vercel root and catalog endpoints returned HTTP 200.
- Live Firebase customer, dealer, admin-claim and service-booking checks passed.
- Android release build passed using the installed Android SDK with `ANDROID_HOME` set for the build process. APK v2 signature verification and emulator installation passed.
- The release APK uses the Android Debug signing certificate. It is installable for assignment demonstration but is not signed with a dedicated production release keystore.

## Remaining external blockers

- Razorpay remains explicitly deferred because account onboarding requires PAN verification. No payment credentials or paid-order evidence are available.
- Actual FCM delivery needs a registered Android push token. The current live user scan found zero registered Expo push tokens.
- Actual email delivery needs a configured sender and provider key. The production service booking returned `email-provider-not-configured`.
- Actual SMS delivery needs TextBee credentials, a paired authorized Android gateway and a recipient number. The service booking returned `phone-number-missing`.
- No GitHub repository URL has been verified or published.
- The local computer and n8n services must remain online for scheduled publishing. The live 09:00 schedule is configured, but the first restored 09:00 cycle has not yet occurred.
- The final assignment score cannot be stated as 115/115 while payment, actual customer push/email/SMS delivery and WhatsApp Status remain unverified.

## Additional execution evidence — 2026-12-26

- Generated and visually reviewed an AI product image from catalog item `pf-01-01` (`AquaOne Smart RO`) using the local Apache-2.0 Segmind-Vega model. The output is a valid 1024×1024 JPEG and is stored under `automation/generated/ai-posts/`.
- Generated catalog-accurate marketing copy and hashtags for the same product using the local Qwen 2.5 0.5B model. No unverified product specification was included.
- Deployed the generated JPEG as a public Vercel static asset. The production alias returned HTTP 200 with `image/jpeg`; the response size and SHA-256 are recorded in `docs/evidence/ai-content-stage-verified.json`.
- A clean unauthenticated Playwright context verified the public Admin login page (HTTP 200), catalog API (HTTP 200, 60 products), generated image URL (HTTP 200), and denial of every tested privileged write route (HTTP 401 or 403). Screenshot and response evidence are under `docs/evidence/`.
- Validated all 60 product image assignments. All 60 files exist, decode successfully, meet the image dimension check, have unique file assignments and unique hashes. Category contact sheets are in `docs/evidence/product-images-review-*.jpg`.
- n8n, image and caption services responded on loopback. Read-only inspection of n8n storage found two inactive copies of the daily workflow, one inactive error workflow, zero configured credentials and zero workflow executions. This is not scheduled-publishing evidence.
- Razorpay remains at account onboarding. No PAN, payment credential or transaction was entered or fabricated.

## Execution update — 2026-12-26, 09:15 UTC

- The rebuilt Expo APK now uses native Firebase Auth persistence with AsyncStorage. It installed and launched on `emulator-5554`; after force-stop and relaunch, the authenticated customer profile remained available. Evidence: `docs/evidence/android-auth-persistence-verified.json`, `android-auth-persisted.png`, and `android-auth-persisted.xml`.
- A live service request submitted from Android and a separate request submitted through the deployed API both persisted in Firestore. The new API-created request appeared in the already-open deployed Admin Service desk without a reload. Evidence: `docs/evidence/admin-live-service-realtime-verified.json` and its before/after screenshots.
- A real pending dealer application was approved from the deployed Admin UI. The account then saw wholesale pricing and could build a bulk cart at the two-unit minimum. No checkout or payment was submitted. Evidence: `docs/evidence/dealer-approval-live-verified.json` and `android-dealer-bulk-cart-min.png`.
- Unauthenticated probes of privileged live mutation routes returned 401 or 403. The public catalog returned 60 customer-priced products and no dealer/wholesale price keys. Evidence: `docs/evidence/live-admin-api-access-check.json`.
- `npm --prefix admin test` passed 26/26 tests. The TextBee test logs a simulated provider 429 while asserting the adapter does not misreport it as delivered. This does not count as SMS delivery.
- EAS build `72f19ef4-3cc0-4195-b71c-77fd076371fe` remains `IN_PROGRESS`. Its protected log endpoint is receiving fresh build output, but no APK artifact has been returned yet. Do not treat the EAS build as completed. The existing local APK is installable but debug-signed.
- Resend signup is still at Google sign-in. No email-provider configuration or actual email delivery is claimed. Google sign-in remains an account-owner step in the open official page.
- Razorpay remains deferred. No paid-order or payment-success evidence exists. Push delivery, SMS delivery, and WhatsApp Status remain unverified.

## Release artifact update — 2026-12-26, 09:21 UTC

The EAS Android build `72f19ef4-3cc0-4195-b71c-77fd076371fe` finished. Its APK is `dist/PUREFLOW-Android-EAS-Preview.apk` (114,859,593 bytes). `apksigner` verified the v2 signature. The certificate differs from the local Android Debug signer. The APK contains arm64-v8a, armeabi-v7a, x86 and x86_64 native libraries, installed successfully on `emulator-5554`, and launched to the live catalog. SHA-256 and integrity evidence: `docs/evidence/eas-apk-integrity.json`; install evidence: `docs/evidence/android-eas-apk-install-launch.json`; actual launch view: `docs/evidence/android-eas-apk-launch.png`.

The APK uses the EAS `preview` internal APK profile and remote signing credentials. No Play Store submission or paid plan was used.

## Referral feature and current rebuild — 2026-12-26, 09:31 UTC

- Added an authenticated referral API using deterministic per-user codes, server-side redemption, self-referral rejection, one-code-per-account enforcement, idempotent duplicate handling, and Firestore tracking. Referral documents are written only through the Admin SDK; clients cannot read or mutate those collections directly.
- Added the mobile referral screen with code sharing, code application, registration count, and clear no-reward wording. Added working Settings and Help & Support screens so their profile rows navigate to real screens.
- Deployed the referral API to the existing public Admin URL. A live test signed in two temporary Firebase users, created a code, applied it, retried it, rejected self-use, verified anonymous/invalid-token denial, verified one Firestore referral, and deleted all temporary test data. Evidence: `docs/evidence/live-referral-verification.json` and `docs/evidence/vercel-referral-deployment-verified.json`.
- Mobile lint and typecheck passed after the new screens. Admin tests pass 28/28, lint and typecheck pass, and the production build passed. A refreshed EAS preview APK is building as `29154b8a-9e20-4036-938a-19aa2de146a7`; the already downloaded APK in `dist/` predates the referral UI until this rebuild finishes.
- WAHA’s docs list free Status endpoints, but WhatsApp’s Help Center says unofficial apps/websites are unsupported and violate its Terms. No WAHA pairing or Status publication was attempted. The bonus remains unverified for policy compliance reasons.

## 2026-12-26 Physical-device FCM follow-up

- Cleared only the PUREFLOW Android app data after the user approved the reset, then relaunched the installed release APK.
- Re-established a reserved test-customer Firebase Auth session on the phone. A live Firebase Admin metadata check confirmed a recent sign-in and a fresh native FCM token timestamp. Account identifiers and token values were not recorded.
- Sent one controlled FCM notification to the single recent device token. Firebase rejected the request with `messaging/mismatched-credential`. No device-delivery claim is made.
- A Cloud Resource Manager IAM-policy read using the configured server credential returned HTTP 403. No IAM binding was changed.
- Generated demo credentials are stored with current-user Windows DPAPI. The transient screenshot that showed the prior generated test password was deleted, and that password was rotated before the current sign-in.
- Existing signed APK was kept. No mobile source changed in this follow-up.
- Admin test suite passed 28/28. Admin lint, Admin TypeScript, Admin production build, mobile lint, and mobile TypeScript all passed after fixing a TypeScript issue in the added diagnostics.

- Compared the supplied three-page Califnco PDF against the checklist and added docs/ASSIGNMENT_PDF_CROSSWALK.md. The original 75-point mobile, 25-point automation, 15-point bonus, recording and public-link requirements are now mapped to current evidence and remaining gaps.

## 2026-12-26 — EAS referral preview and runtime follow-up

- EAS build 29154b8a-9e20-4036-938a-19aa2de146a7 finished as an Expo SDK 58 Android preview build. Downloaded the APK to `dist/PUREFLOW-Android-EAS-Referral-Preview.apk` and verified its signature and ARM64/x86_64 libraries. It uses the same signing certificate as the previously tested APK.
- Installed the updated APK over the existing app on the physical Android phone without clearing app data and confirmed the app process launched.
- n8n health returned HTTP 200 and the repaired Windows startup task was running. Existing evidence confirms one active daily workflow at 09:00 Asia/Kolkata, the duplicate publication workflow inactive, and a successful scheduled Instagram execution linked to its Firestore record. See `docs/evidence/eas-referral-preview-install-verified.json` and `docs/evidence/n8n-runtime-recovery-and-workflow-state.json`.
- Razorpay remains deferred. The EAS profile is `preview`, so this artifact is an installable preview rather than a production release.


- Read the configured n8n SQLite database in read-only mode to verify its live workflow rows. The production post workflow is active with a daily 09:00 trigger, the duplicate post workflow is inactive, and the error logger is active. The service health endpoint returned HTTP 200. Exact state is saved in `docs/evidence/n8n-runtime-recovery-and-workflow-state.json`.


## 2026-12-26 — Admin claim provisioning

- The explicitly confirmed account `praharshinignanambika@gmail.com` did not exist in Firebase Authentication. Created it with a randomly generated, undisclosed initial password, preserved existing custom claims, and set `admin: true`. Readback verified the claim in project `pureflow-982c2`.
- Firebase accepted a password-reset email request. The account owner must set the password through that email before Admin sign-in can be verified. Password reset delivery and dashboard login are still pending.
- Evidence: `docs/evidence/firebase-admin-claim-provisioned.json` and `docs/evidence/firebase-admin-access-onboarding.json`.


## 2026-12-26 — GitHub push preparation

- Created a local `main`-branch commit for the designated PUREFLOW workspace and configured the user-provided `https://github.com/praharshinambika-eng/pure` as `origin`. The project has 475 tracked files. Gitleaks 8.30.1 reports zero staged-tree findings.
- The Meta-token backup folder, runtime credentials, screenshot captures with account text, and one identifier-bearing smoke record are excluded from the Git tree. The EAS APK remains outside the Git repository because the distribution artifact is larger than GitHub’s ordinary per-file limit.
- The repository push is pending GitHub CLI device authorization in the official login window.

