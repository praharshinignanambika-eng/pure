# PUREFLOW setup and demonstration guide

## Prerequisites

- Node.js 22.13+ and npm 10+.
- A Firebase project with Email/Password Authentication enabled and a Firestore database.
- A Vercel project for the Next.js admin/API routes.
- Razorpay test keys for checkout. No live key is required.
- Expo account/EAS for a cloud APK build. An Android SDK is required for local Gradle builds.

## Install and start

1. Copy `.env.example` to `mobile/.env` and `admin/.env.local`. Fill the matching public Firebase variables in each file. Keep service account JSON and Razorpay secret only in the admin server environment.
2. From the repository root run `npm install`.
3. Run `npm run mobile` for the Expo client.
4. Run `npm run admin:dev` for Next.js at `http://localhost:3000`.
5. Set `EXPO_PUBLIC_API_BASE_URL` to the reachable admin URL. For an Android emulator, use a host-reachable address such as `http://10.0.2.2:3000`, not emulator `localhost`.

## Firebase bootstrap

1. Enable email/password in Firebase Authentication and create the Firestore database.
2. Deploy `firestore/firestore.rules` and `firestore/firestore.indexes.json` with `firebase deploy --only firestore:rules,firestore:indexes`.
3. Create an admin identity through Firebase Authentication. Use its UID with a service account held only in a trusted shell environment to run `npm run admin:set-claim`. This script preserves other custom claims and sets `admin: true` for the explicitly named UID. Never expose service-account JSON to the mobile client.
4. Seed 50 catalog records and their restricted dealer prices with `npm run admin:seed:products`.
5. Create customer accounts from the mobile auth screen. Self-service signup always creates role `customer`. Dealer applications remain pending until an admin decision.

The Firebase Spark plan has no deployed Cloud Functions or Firebase Storage. This project uses Vercel server routes with Firebase Admin for price-validated order creation, Razorpay order creation/signature verification, admin status changes, and dealer decisions. Images are expected to be hosted through Cloudinary when configured.

## Test checkout

1. Configure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` as Vercel/local server variables using **test-mode** keys. Set `EXPO_PUBLIC_API_BASE_URL` in the mobile app to the server URL.
2. Sign up or sign in, add a seeded product, fill the delivery form, and continue to the Razorpay Checkout test page.
3. Razorpay documents mock-bank success/failure paths and publishes test payment methods in its current test-card documentation. Use those test values only in test mode. A real charge is not made with test keys. See [Razorpay test card details](https://razorpay.com/docs/us/payments/payments/test-card-details).
4. A success callback is not enough to mark the order paid. The app submits Razorpay's order ID, payment ID, and signature to `/api/checkout/verify`. The server checks the HMAC signature before it marks the Firestore record paid. If this call fails, the app does not show confirmation.
5. Open the admin app. The Firestore `orders` listener should show the same ID that the success screen displays. Change the status in the admin table and check the corresponding Firestore document.

The order ID is a Firestore document ID created server-side before Razorpay order creation. The checkout API verifies Firebase ID tokens and reads price/stock from Firestore. Approved dealers are charged from `dealerPricing`, which Firestore rules restrict to approved dealers/admins. The mobile request never supplies a trusted price.

## Security and service configuration

- `FIREBASE_SERVICE_ACCOUNT_JSON`, Razorpay secrets, Meta tokens, AI keys, and Cloudinary API secrets are server/automation-only. Do not put them in `EXPO_PUBLIC_*` or `NEXT_PUBLIC_*` variables.
- Firestore client writes to orders and payment state are denied. The trusted Next.js routes use Firebase Admin.
- Admin sign-in requires a Firebase Auth user with an admin custom claim. Editing `users/{uid}.role` cannot grant admin.
- Dealer approval, rejection, and suspension use admin-only routes. Retail documents do not contain wholesale prices.
- The app includes generated category-relevant product photography. For exact SKU photos, upload each photo to Cloudinary and set that product's HTTPS `imageUrl` using the admin editor/API. Image URLs are never replaced with an unrelated stock image.
- OpenStreetMap map selection uses a Leaflet WebView. Users may grant foreground location permission. Address text is entered/edited in the form.
- Email delivery is optional through Resend. Configure `RESEND_API_KEY` and `EMAIL_FROM` on the Vercel server, and verify the sender domain in Resend. Do not put these values in mobile variables.
- Mobile push uses Expo Notifications. Add the Android Firebase app and `mobile/google-services.json`, then configure FCM v1 service-account credentials in EAS. Build a development or preview APK and test on a supported device. Expo Go is not a valid Android remote-push test for current SDKs. Push behavior has not been device-tested here.
- Admin notifications show Firestore records live. Server routes attempt push/email only when providers are configured and return delivery results. No provider is configured in this workspace.

## Admin deployment

1. In Vercel, import the repository and set the root directory to `admin`.
2. Configure `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, and `NEXT_PUBLIC_FIREBASE_APP_ID`.
3. Configure server-only `FIREBASE_SERVICE_ACCOUNT_JSON`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET`. Add optional `RESEND_API_KEY` and `EMAIL_FROM`.
4. Deploy. Set mobile `EXPO_PUBLIC_API_BASE_URL` to the deployed HTTPS origin, then rebuild the mobile app.
5. Verify the Vercel deployment URL and run the live order flow below. No Vercel token/project is currently linked, so no URL is claimed.

## n8n Instagram workflow

Import `automation/pureflow-instagram-daily.json` and `automation/pureflow-instagram-error-handler.json`. Follow [automation/README.md](../automation/README.md). Add a sheet reference photo URL for each row. Configure Google Sheets OAuth, `GEMINI_API_KEY`, a restricted Cloudinary unsigned upload preset, `INSTAGRAM_BUSINESS_ACCOUNT_ID`, and `INSTAGRAM_ACCESS_TOKEN` as n8n credentials/environment. Connect the error workflow and activate the daily schedule only after a manual test. Meta account eligibility and permissions are an external authorization prerequisite.

## Android APK

`mobile/eas.json` has an internal APK `preview` profile and a production App Bundle profile. To produce an installable APK with EAS, install/sign in to EAS CLI and run `eas build --platform android --profile preview` from `mobile/`. Expo documents APK profiles using `distribution: internal` or `android.buildType: apk` ([Expo APK guide](https://docs.expo.dev/build-reference/apk/)). An APK has not been generated here because EAS credentials/account access and local Android SDK/ADB were unavailable.

## Verification checklist

- [x] Mobile TypeScript strict check.
- [x] A clean install and Expo web export from a temporary copy outside OneDrive bundled routes and all 50 product images. Direct export from the OneDrive workspace can hit Metro `EINVAL` on Cloud Files reparse points.
- [x] Expo Doctor 19/20 on Expo SDK 58. Reanimated 4.9.0 / Worklets 0.15.0 match the installed RN 0.88.2 peer range; the SDK minor-version table expects an older pair.
- [x] Admin ESLint and production Next.js build with TypeScript check.
- [x] Admin unit tests 7/7 and Firestore emulator rules tests 5/5.
- [x] Workflow JSON parse check. Live n8n execution and Instagram publishing remain unverified.
- [x] Product catalog integrity and 50 distinct local WebP asset checks.
- [ ] Deploy Firestore rules/indexes to a configured project.
- [ ] Seed live Firestore catalog and verify all 50 documents.
- [ ] Register/login with a configured Firebase project.
- [ ] Run Razorpay test checkout and inspect the exact same Firestore order ID in mobile and admin.
- [ ] Approve a dealer and verify catalog/checkout wholesale role pricing.
- [ ] Book service and update it from the admin portal.
- [ ] Verify push delivery on a supported Android device.
- [ ] Import and manually test n8n workflow, then verify a real Instagram media ID.
- [ ] Deploy admin to Vercel and produce/install an Android APK.

## Dependency audit note

`npm audit` reports eight findings across the production dependency tree. Two high findings are in the `domutils`/`css-select` path pulled by `react-native-svg` and have no published npm fix according to the audit output. The `minimatch` findings are reached through Expo fingerprint tooling. `npm audit fix` currently fails dependency resolution. `npm audit fix --force` proposes downgrading Expo to SDK 52, so it was not applied because that would break the selected Expo SDK 58 stack. Recheck the audit after upstream Expo/SVG dependency updates.


