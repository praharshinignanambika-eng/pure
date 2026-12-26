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
- Latest artifact is the EAS build `29154b8a-9e20-4036-938a-19aa2de146a7`, profile `preview`, status `FINISHED`.
- Downloaded APK: `dist/PUREFLOW-Android-EAS-Referral-Preview.apk`. SHA-256 is `26433AB2668863C18B05DBAE82E16E0DAE6AE6C4BEABF8AD0A98E1537794A192`.
- `apksigner verify` passed. The APK contains ARM64 and x86_64 libraries and matches the prior EAS signing certificate. It installed over the previous app on the physical Android phone and the app process launched.
- APK bundle inspection confirmed the live Firebase project and public Admin origin are embedded.
- Direct download link: [PUREFLOW Android preview APK](https://expo.dev/artifacts/eas/Adrg0wbvElOpFDbbyOPs_ekg3aeU1QxxPDW6Dbrnd2w.apk). EAS lists its expiration as 2027-01-09.
- This is an installable signed EAS preview build, not a store-production profile. The final assignment remains incomplete while Razorpay and live notification delivery remain unverified.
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

- The confirmed Firebase Admin account has an `admin: true` claim. Its owner must finish password setup and sign in before dashboard access is end-to-end verified.
- FCM token registration succeeded, but a controlled send was rejected with `messaging/mismatched-credential`. No push was delivered.
- Resend direct sign-in is waiting for the account owner’s email verification code. Resend API credentials and actual order-email delivery remain unverified.
- TextBee has no configured gateway or verified SMS delivery. SMS must remain zero-cost, including carrier charges.
- Razorpay remains deferred pending legitimate test-mode access. No successful payment or paid-order synchronization is claimed.
- The GitHub repository push is waiting for official GitHub CLI authorization. Local source has been committed and secret-scanned.
- WhatsApp Status is not claimed because supported zero-cost publication was not verified and WAHA use may conflict with WhatsApp terms.
