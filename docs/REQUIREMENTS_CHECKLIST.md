# PUREFLOW requirements checklist

Statuses reflect current evidence. Live backend checks do not imply a complete customer-to-payment-to-Admin acceptance flow.

| Assignment requirement | Status | Evidence / remaining work |
|---|---|---|
| Customer mobile, navigation and visual design | TESTED | SDK 58 APK installed and launched on emulator; actual home screenshot at `docs/evidence/android-launch-check.png`. Full authenticated Android customer journey remains unverified. |
| Customer Firebase Auth and session | LIVE_VERIFIED (API) | Temporary real Firebase Auth account/token passed production API validation. Mobile UI sign-in on emulator was not completed. |
| Catalog, 60 products and Firestore seed | LIVE_VERIFIED | 60 products seeded in `pureflow-982c2`; production `/api/catalog` returned all 60. Product seed integrity tests pass. |
| SKU-specific local product assets | TESTED | Unit test verifies a distinct optimized local asset per catalog SKU. Manufacturer identity and all 60 image matches have not been independently reviewed. |
| Search, filters, cart and product detail | IMPLEMENTED | Source present and mobile compile/lint pass. Full interaction journey on Android is not tested in this run. |
| Saved addresses and OpenStreetMap | IMPLEMENTED / previously TESTED | Existing OSM picker and saved-address flow remain. Earlier emulator map test is documented; not repeated in this run. |
| Dealer registration/application UI | IMPLEMENTED | UI and Firestore application flow exist. Actual application submission and Admin UI approval journey not performed. |
| Dealer wholesale pricing and boundary | LIVE_VERIFIED (API) | Customer catalog excludes dealer price fields; approved dealer gets wholesale price; anonymous direct `dealerPricing` read returns 403. |
| Dealer bulk order checkout/history | IMPLEMENTED | UI and server checkout paths exist. Actual paid bulk order is blocked by missing Razorpay test credentials. |
| Admin authentication boundary | LIVE_VERIFIED (API) | Real custom-claim token reached Admin input validation; dealer token was denied with 403. Admin browser sign-in with a project owner account is not shown in evidence. |
| Admin product/dealer/order/service UI | DEPLOYED / partially tested | Production app is live. Catalog API and service backend tested. Full UI workflows for product management, dealer decisions and orders remain untested. |
| Firebase Auth, Firestore, rules and indexes | LIVE_VERIFIED | CLI authenticated; intended project confirmed; rules/indexes deployed; live seed and Auth/API checks passed. |
| Customer-to-Admin live order synchronization | BLOCKED | No real paid order created. Need a live Razorpay test transaction and a single matching order verified in mobile, Firestore and Admin without refresh. |
| Razorpay Test Mode and signature verification | BLOCKED (live) / TESTED (unit) | HMAC verification tests pass. No `RAZORPAY_KEY_ID` or `RAZORPAY_KEY_SECRET` configured, so provider order/payment is not tested. |
| Atomic inventory reservation | IN_PROGRESS | Checkout validation exists. Cross-checkout reserve/decrement/release behavior is not proven. |
| Service booking and idempotency | LIVE_VERIFIED (API) | Live non-payment acceptance booking `BcfYlVU6UE5NpdnFDhFb` is present in Firestore with status `requested`. A second POST reused the same booking ID. See `docs/evidence/live-service-booking-smoke.json`. |
| FCM push delivery | BLOCKED | Live readiness scan found zero registered Expo push tokens. The service booking returned `device-token-missing`. No device receipt is claimed. |
| Email delivery | BLOCKED | The live service booking returned `email-provider-not-configured`. No provider sender or inbox receipt was verified. |
| SMS delivery | BLOCKED | The live service booking returned `phone-number-missing`. No gateway key, paired Android gateway or actual handset delivery is verified. |
| Admin Vercel deployment | DEPLOYED / LIVE_VERIFIED | [https://pureflow-admin-six.vercel.app](https://pureflow-admin-six.vercel.app) and `/api/catalog` return HTTP 200. |
| Android release APK | LIVE_VERIFIED | APK at `mobile/android/app/build/outputs/apk/release/app-release.apk`; v2 signature verifies; installed/launched on emulator. Uses Android Debug certificate, not production keystore. |
| n8n daily Instagram workflow | LIVE_VERIFIED | Active workflow `AJ9rMu5wskzJLnQI` completed scheduled trigger execution `16` without manual execution. The live schedule is restored to 09:00 Asia/Kolkata and the duplicate workflow is inactive. Evidence is in `docs/evidence/instagram-scheduled-run-latest.json` and `docs/evidence/n8n-daily-schedule-restored-verified.json`. |
| AI image/caption generation | LIVE_VERIFIED (scheduled) | Scheduled run generated a product-specific image and caption for `HomeFlow UF Classic`, uploaded the image to public Vercel Blob and recorded it in Firestore. See `docs/evidence/instagram-published-post-verified.json`. |
| Instagram publishing | LIVE_VERIFIED (scheduled) | Meta Graph media lookup verified media ID `18066338465647321` and permalink [instagram.com/p/DhZ4rzBlVvm](https://www.instagram.com/p/DhZ4rzBlVvm/). Firestore record status is `published`. Token expiry and refresh are not verified. |
| WhatsApp Status bonus | NOT_STARTED | No verified supported WAHA Status publishing or actual post. |
| Security/dependency audit | PARTIALLY TESTED | Live role boundaries tested. Expo Doctor warning and prior transitive npm audit findings remain; no forced downgrade applied. |

## Score evidence

No full assignment score is claimed. The scheduled Instagram publication is verified. Razorpay payment and paid-order synchronization remain deferred. Actual push, email and SMS delivery, complete mobile and dealer UI journeys, GitHub publication and WhatsApp Status remain unverified or blocked.

## Current evidence corrections — 2026-12-26, 09:15 UTC

This dated addendum supersedes earlier checklist entries that described the newer live Android, dealer, Admin synchronization, or Instagram checks as untested or blocked.

| Requirement | Current status | Evidence / boundary |
|---|---|---|
| Android Firebase Auth persistence | LIVE_VERIFIED | `docs/evidence/android-auth-persistence-verified.json`; profile survived process restart on emulator. |
| Live service booking synchronization | LIVE_VERIFIED | Firestore record appeared in deployed Admin without reload; `docs/evidence/admin-live-service-realtime-verified.json`. |
| Dealer application and approval | LIVE_VERIFIED | Pending application approved through Admin; dealer status changed in Firestore; `docs/evidence/dealer-approval-live-verified.json`. |
| Dealer wholesale and minimum bulk cart | LIVE_VERIFIED (cart only) | Approved dealer saw lower prices and quantity minimum. No checkout or payment; `docs/evidence/android-dealer-bulk-cart-min.png`. |
| Public catalog pricing isolation | LIVE_VERIFIED | 60 retail records, no dealer price keys; privileged mutation probes returned 401/403; `docs/evidence/live-admin-api-access-check.json`. |
| Admin local unit suite | TESTED | 26/26 tests passed in the latest run. |
| EAS release APK | IN_PROGRESS | EAS build `72f19ef4-3cc0-4195-b71c-77fd076371fe`; no artifact yet. |
| Resend/email | BLOCKED on Google account-owner sign-in | Official OAuth tab remains at Google identifier; no email delivery claimed. |
| Razorpay payment and paid order sync | DEFERRED | PAN onboarding requirement; no credentials or payment transaction. |
| Actual push, SMS, and WhatsApp Status | NOT VERIFIED | Existing code/adapter tests do not prove delivery. |

## EAS artifact update — 2026-12-26, 09:21 UTC

| Requirement | Status | Evidence |
|---|---|---|
| Signed universal Android APK | LIVE_VERIFIED | `dist/PUREFLOW-Android-EAS-Preview.apk`; `docs/evidence/eas-apk-integrity.json` confirms v2 signature, non-debug certificate, four ABIs and SHA-256. |
| APK installation and launch | LIVE_VERIFIED | Installed and launched on `emulator-5554`; `docs/evidence/android-eas-apk-install-launch.json` and `android-eas-apk-launch.png`. |
| Live catalog in EAS APK | LIVE_VERIFIED (visual launch) | Actual launch screenshot shows product cards, product names, prices and catalog images. Full authenticated customer transaction remains separate. |

## Referral and policy update — 2026-12-26, 09:31 UTC

| Requirement | Status | Evidence |
|---|---|---|
| Referral code generation and sharing UI | TESTED (source) | Screen is typechecked/linted and included in the active EAS rebuild. |
| Referral API and Firestore tracking | LIVE_VERIFIED | `docs/evidence/live-referral-verification.json` covers code generation, redemption, idempotency, self-referral denial, invalid/anonymous token denial, and test-data cleanup. |
| Settings and support profile actions | TESTED (source) | New route screens are included in mobile lint/typecheck; refreshed APK is pending. |
| WhatsApp Status automation | BLOCKED by supported-use constraint | WAHA provides unofficial Web-based automation; WhatsApp says unofficial apps/websites violate its Terms. No account was linked. Source references in `docs/BLOCKERS.md`. |
| Refreshed APK containing referral screens | IN_PROGRESS | EAS build `29154b8a-9e20-4036-938a-19aa2de146a7`. |

## Latest live-device update, 2026-12-26

- Android app reset and live demo sign-in: VERIFIED.
- Native FCM token registration: VERIFIED.
- Actual FCM notification receipt: BLOCKED by `messaging/mismatched-credential`. Do not award push-delivery credit.
- Razorpay Test Mode payment: DEFERRED under the existing PAN/onboarding decision. No fake paid order exists.
- Email and SMS delivery: remain unverified until provider credentials or a zero-cost authorized gateway are configured.
