# Deployment status

## Admin on Vercel

- Production project `pureflow-admin` is deployed at [https://pureflow-admin-six.vercel.app](https://pureflow-admin-six.vercel.app).
- Latest verified production deployment loaded the public root with HTTP 200 and served `/api/catalog` with HTTP 200 and all 60 seeded products.
- `NEXT_PUBLIC_FIREBASE_*` values and `FIREBASE_SERVICE_ACCOUNT_JSON` are configured as production environment variables. The service-account value remains encrypted in Vercel and ignored locally.
- Firebase ID token verification uses `jose` in Next server routes to avoid the prior `firebase-admin/auth` ESM runtime failure.
- Live access tests confirmed customer retail output, approved dealer wholesale output, dealer denial from admin mutations and admin custom-claim recognition.
- Razorpay, email and TextBee variables are not configured. A successful payment and actual notification deliveries are not verified.

## Android APK

- Expo SDK is `58.0.0`; Android application ID is `com.pureflow.watercare`.
- Ignored `mobile/.env.local` points the app to the live Firebase project and Admin API origin.
- Local Android SDK was found at `%LOCALAPPDATA%\Android\Sdk`. Build commands set `ANDROID_HOME` and `ANDROID_SDK_ROOT` for the process; no system-wide setting was changed.
- The release APK is at `mobile/android/app/build/outputs/apk/release/app-release.apk`.
- The APK v2 signature verifies, the APK installed on emulator `emulator-5554`, and the app launched. The build uses the Android Debug certificate, not a dedicated release keystore.
- Expo EAS CLI is authenticated, but the current artifact was built locally rather than by EAS cloud build.

## Firebase

- Confirmed project: `pureflow-982c2` (display name PUREFLOW).
- Android and web applications are registered. Real Android Firebase configuration is present locally and ignored by Git.
- Firestore rules and indexes were deployed. The catalog seed created 60 products without duplicate IDs.
- Live REST check confirmed public `dealerPricing` reads are rejected with HTTP 403.

## Reproduction commands

From the project root:

```powershell
npm run lint --workspace admin
npx tsc --noEmit -p admin/tsconfig.json
npm test --workspace admin
npm run build --workspace admin
npx firebase-tools projects:list --json
npx vercel whoami
npx eas-cli whoami
```

For a local APK build, set `ANDROID_HOME` and `ANDROID_SDK_ROOT` to `%LOCALAPPDATA%\Android\Sdk`, then run `gradlew.bat assembleRelease --no-daemon` from `mobile/android` (the workspace `R:` alias is available to shorten native paths).

## Still required

Configure Razorpay test credentials, provider notification credentials, and authorized Meta/Instagram plus public-image-host credentials before performing the remaining acceptance tests. Do not enable billing or use real-money transactions.
