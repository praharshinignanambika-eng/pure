# PUREFLOW test report

## Live verification

| Check | Result | Evidence |
|---|---|---|
| Firebase CLI/project | LIVE_VERIFIED | Authenticated CLI listed active project `pureflow-982c2`. |
| Firestore catalog | LIVE_VERIFIED | Live seed contains 60 products. Deployed public `/api/catalog` returns HTTP 200 with 60 rows. |
| Customer Firebase Auth | LIVE_VERIFIED | Temporary Firebase Auth account obtained a real ID token and used the deployed catalog route successfully. Account removed after the test. |
| Dealer authorization/pricing | LIVE_VERIFIED | Customer response had no dealer-price field. After setting the test user to approved dealer, deployed API returned dealer pricing. The test user was deleted. |
| Admin authorization boundary | LIVE_VERIFIED | Dealer token got HTTP 403 for admin product mutation. A temporary user with a real Firebase `admin` custom claim passed token authorization and reached request validation. Temporary user deleted. |
| Firestore dealer price isolation | LIVE_VERIFIED | Anonymous REST read of `dealerPricing` returned HTTP 403. |
| Service booking | LIVE_VERIFIED | Deployed API created a Firestore booking for the temporary Auth UID. Repeated idempotency key reused the same booking. Temporary booking, session and notification records were removed. |
| Vercel deployment | DEPLOYED | [https://pureflow-admin-six.vercel.app](https://pureflow-admin-six.vercel.app) root and `/api/catalog` returned HTTP 200 after the `jose` runtime fix. |
| Android release APK | LIVE_VERIFIED | `mobile/android/app/build/outputs/apk/release/app-release.apk` passed APK v2 signature verification, installed on `emulator-5554`, launched with a running process, and showed no recent fatal/JS error. Packaged bundle contains the production API origin and Firebase project ID. |
| Real-time order lifecycle | BLOCKED | No Razorpay test credentials are configured. No actual paid order was created, so mobile/Admin/Firestore order-ID synchronization and status-update acceptance have not been demonstrated. |
| Push/email/SMS delivery | BLOCKED | No actual provider delivery has been confirmed in this run. |
| Instagram automation | BLOCKED | Workflow is not active. No official Meta publishing credential, public image-host credential, real publication or scheduled run is verified. |

## Local verification

| Check | Result | Evidence |
|---|---|---|
| Admin TypeScript | TESTED | `npx tsc --noEmit -p tsconfig.json` passed after the token verifier change and live integration test was added. |
| Admin lint | TESTED | `npm run lint` passed. |
| Admin unit tests | TESTED | `npm test` passed 15/15. Includes payment HMAC, order policy, catalog/image assets, automation structure, notification request behavior and service validation. Provider delivery is not mocked as success. |
| Admin production build | TESTED | `npm run build` completed successfully and generated API routes. |
| Expo config | TESTED | `npx expo config --type public --json` reports SDK `58.0.0` and Android ID `com.pureflow.watercare`. |
| Android build | TESTED | `gradlew.bat assembleRelease --no-daemon` succeeded using the workspace `R:` alias and SDK at `%LOCALAPPDATA%\Android\Sdk`. |
| APK signature | TESTED | `apksigner verify --verbose` returned `Verifies`; v2 signer is the Android Debug certificate. |
| Existing Firestore rules emulator suite | TESTED | Earlier local run passed 6/6. Live deployed rules were also checked for anonymous dealer pricing denial. |

## Build notes and limits

- The first APK rebuild attempt failed because neither `ANDROID_HOME` nor `ANDROID_SDK_ROOT` was set. The SDK was present at `%LOCALAPPDATA%\Android\Sdk`; setting both variables for the build process resolved it without system-wide changes.
- Gradle initially reused an old Metro bundle because it did not consider the changed `.env.local` an input. Forcing `:app:createBundleReleaseJsAndAssets --rerun-tasks` regenerated the bundle. The repackaged APK was then checked for the real project ID and deployed API origin.
- The installed APK is a release variant signed with the Android Debug certificate, not a dedicated production keystore.
- Expo Doctor’s 19/20 version-table warning and the earlier npm audit findings remain as previously documented. No downgrade or forced dependency remediation was applied.

## Additional live checks — 2026-12-26

| Check | Result | Evidence |
|---|---|---|
| Public Vercel login page | PASS — HTTP 200, sign-in form visible with no session | `docs/evidence/vercel-public-live-check.png` |
| Public catalog API | PASS — HTTP 200, 60 products | `docs/evidence/vercel-live-check.json` |
| Privileged routes without auth | PASS — all probed mutation routes denied with HTTP 401 or 403 | `docs/evidence/vercel-live-check.json` |
| AI image generation | PASS — local model generated 1024×1024 JPEG for catalog SKU `pf-01-01`; visually reviewed | `docs/evidence/ai-content-stage-verified.json` |
| AI caption generation | PASS — local Qwen service returned product-specific copy and allowed hashtags | `docs/evidence/ai-content-stage-verified.json` |
| Public image hosting | PASS for this generated asset — Vercel static URL returned HTTP 200 and `image/jpeg` | `docs/evidence/vercel-live-check.json` |
| Product image integrity | PASS — 60 unique assignments and valid, non-duplicate files | `docs/evidence/product-image-integrity.json` |
| n8n scheduled Instagram publishing | BLOCKED — workflows inactive and credential store empty; no execution exists | `docs/evidence/n8n-stage-check.json` |

## Current execution — 2026-12-26, 09:15 UTC

- The latest Admin test command passed 26/26 tests. See the command output captured in this execution record; provider mocks are not live delivery evidence.
- Live unauthenticated mutation probes returned 401 for dealer/service operations and 403 for product mutations. The live public catalog returned 60 customer products with no wholesale/dealer price fields. Evidence: `docs/evidence/live-admin-api-access-check.json`.
- Live Admin synchronization, dealer approval, Android persisted login, and dealer minimum bulk-cart evidence are listed in `docs/PROGRESS.md` and `docs/REQUIREMENTS_CHECKLIST.md` dated 09:15 UTC.
- EAS build remains in progress and has no downloadable APK artifact yet. Existing local APK remains installable and debug-signed.
- Resend is not connected. Google sign-in is still awaiting completion in the official browser page. No email delivery is claimed.
- Razorpay is deferred; there is no payment-success or paid-order test evidence.
- FCM and SMS remain implementation-only/unverified for delivery. WhatsApp Status is unverified.

## EAS artifact update — 2026-12-26, 09:21 UTC

- EAS Android build finished and produced `dist/PUREFLOW-Android-EAS-Preview.apk`.
- V2 signature verification passed. The EAS certificate differs from the local debug certificate. Four ABI directories are present. The SHA-256 is in `docs/evidence/eas-apk-integrity.json`.
- Clean emulator installation and launch passed. Evidence is under `docs/evidence/android-eas-apk-*`.
- The earlier 09:15 statement that EAS had no artifact is historical and superseded by this update.

## Referral verification — 2026-12-26, 09:31 UTC

- Admin tests passed 28/28, including new referral-code normalization and determinism tests.
- `npx tsc --noEmit` and `npm run lint` passed for Admin after route changes. `npm run build` passed and generated `/api/referrals`.
- Mobile lint and TypeScript checks passed after adding referral, settings and support screens.
- Public referral API checks passed against production. Temporary Firebase users and referral documents were cleaned up; evidence is in `docs/evidence/live-referral-verification.json`.
- Refreshed EAS APK build `29154b8a-9e20-4036-938a-19aa2de146a7` is still in progress. The currently installed EAS APK is the prior build and does not contain the new screens.

## 2026-12-26 physical Android FCM verification

- App-data clear and APK relaunch: PASS on the authorized phone.
- Reserved demo customer sign-in: LIVE-VERIFIED through a fresh Firebase Auth `lastSignInTime`.
- Native FCM token registration: LIVE-VERIFIED through the user profile document timestamp. Token value omitted.
- FCM dispatch: FAIL. One send to the single recent token returned `messaging/mismatched-credential`.
- Device receipt: NOT VERIFIED because Firebase rejected the send.
- IAM diagnosis: server credential could not read the project IAM policy, HTTP 403. No role or project setting was changed.
- Admin tests: 28 passed, 0 failed.
- Admin lint: passed.
- Admin TypeScript: passed.
- Admin production build: passed.
- Mobile lint and TypeScript: passed.
- Existing release APK remains installed. SHA-256 `01B890296EF458DDEA8A232B58EE3A09DC63144C3FE050AC13543D469014A156`.

## 2026-12-26 — Android and n8n follow-up

- EAS build status: FINISHED. APK signature verification: passed. ARM64 and x86_64 ABI check: passed. Physical-device update install: passed. Application process after launch: present.
- n8n health endpoint: HTTP 200. Windows startup task state: Running. Daily schedule evidence: active at 09:00 Asia/Kolkata. Latest stored schedule evidence identifies an automatic successful run with a published Instagram permalink and verified Firestore publication record.
- A standalone n8n CLI export attempt returned no workflows because its CLI context did not match the running service configuration. No workflow was changed, and no claim is based on that export. The running service and previously saved workflow evidence remain the source of truth.


- n8n configured database read-only verification passed. Three workflow records were present. Production schedule is active at 09:00 Asia/Kolkata, duplicate post workflow inactive. Existing latest execution evidence records an automatic successful publication and a corresponding verified Firestore record.


## Admin claim provisioning

- Firebase Admin SDK user lookup initially returned `auth/user-not-found` for the confirmed account. The account was then created and `admin: true` was read back successfully. Existing custom claims were preserved.
- Firebase accepted a password-reset email request. Actual email receipt and successful login to the deployed dashboard have not yet been verified, so Admin login remains pending.


## GitHub push preparation

- Gitleaks 8.30.1 scanned the staged tree with full redaction and found zero secret matches. Local token backups, runtime credentials, screenshot captures, and one identifier-bearing smoke record are excluded by `.gitignore` and remain in the workspace.


- Unauthenticated HTTP reachability check for the prior automatic Instagram publication returned 200 for the public image (image/jpeg) and 200 for its Instagram permalink. Evidence: `docs/evidence/instagram-assets-publicly-verified.json`.

