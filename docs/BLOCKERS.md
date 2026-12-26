# PUREFLOW remaining blockers

## Resolved in the latest run

- Firebase CLI OAuth and project access are authenticated for active project `pureflow-982c2`.
- Vercel CLI authentication and production deployment are verified. Public URL: [https://pureflow-admin-six.vercel.app](https://pureflow-admin-six.vercel.app).
- Expo EAS CLI authentication is verified. A local release APK was built and installed successfully.
- The production Admin catalog API’s Firebase Admin ESM runtime error is resolved with server-side Firebase ID token verification through `jose`.
- Live Auth, retail/dealer price boundaries, admin custom-claim verification and service-booking idempotency have been tested against the deployed Vercel/Firebase project.

## Remaining items requiring provider setup or account-owner action

| Provider/device | Missing requirement | Secure setup location | Work that remains blocked |
|---|---|---|---|
| Razorpay | Test key ID and secret | Vercel encrypted production environment variables. Required names are `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Do not send values in chat. | Server-side Razorpay order creation, real Test Mode payment, signature verification with provider response, paid Firestore order and complete customer-to-Admin order lifecycle. |
| Email provider | Provider API key and permitted sender configuration | Vercel encrypted environment variables for the existing notification adapter. | Actual order/service email delivery and inbox verification. |
| FCM/Expo push | Installed device push token and configured delivery credentials/permissions, if required by the selected Expo push path | Provider credential store / Vercel environment, never client source | Actual push delivery and receipt on a physical supported device. Emulator can launch the APK but no push delivery was demonstrated. |
| TextBee | API key, paired Android gateway device and authorized destination | Vercel encrypted environment plus TextBee’s own credential store | Actual SMS send and recipient delivery confirmation. Carrier/device service must be available. |
| Cloudinary or equivalent | No Cloudinary account is needed for the implemented path. Vercel Blob is configured and verified. | Vercel encrypted environment and protected upload route | No blocker for current public image hosting. |
| Meta/Instagram | Development-mode authorization for `@pureflow486` and required profile/publishing scopes are configured. Token is DPAPI-protected. | `automation/runtime/meta-instagram-access-token.dpapi` | Scheduled publication is verified. Token expiration and supported refresh configuration remain unverified. |
| GitHub | Existing repository URL or authorization to create/push the project repository | GitHub CLI/browser session | Public source repository URL and remote push verification. No repo URL was verified. |
| WAHA/WhatsApp | Authorized secondary number and verified free-edition Status capability | Local protected runtime configuration | Actual Status publication. Not verified and remains optional bonus work. |

## Important environment notes

- `admin/.env.local` and `mobile/.env.local` are ignored by Git. The Firebase Admin service-account credential is only in the ignored Admin environment and Vercel’s encrypted variable store. Public Firebase settings and the production API origin are in the ignored mobile environment.
- Firestore rules and indexes have been deployed to the confirmed Firebase project. The live catalog is seeded with 60 items.
- n8n, local AI services, Vercel Blob and Meta publishing are configured. Scheduled execution `16` published an actual post. The live workflow is active at 09:00 Asia/Kolkata and the duplicate workflow is inactive. The host computer must stay online.
- The release APK uses the Android Debug signing certificate. It installs and launches, but a dedicated production keystore has not been created.
- No monetary spending or billing activation was performed.

## Verified account and automation state

- The local n8n owner account is configured and authenticated. Credentials remain in the ignored runtime and process environment.
- The daily workflow is active and has one verified automatic execution that published the AI-generated product post. The source export and evidence are under `automation/` and `docs/evidence/`.
- Razorpay remains deferred at account onboarding. The assignment owner must complete PAN verification through the official Razorpay page before test credentials or actual test-mode checkout can be configured. No PAN should be sent through chat.
- Actual notification delivery remains blocked by missing device token, email-provider configuration and SMS recipient/gateway setup. A live service-booking test returned these exact reasons and is recorded in `docs/evidence/live-service-booking-smoke.json`.

## Active account/build blockers — 2026-12-26, 09:15 UTC

| Item | Exact state | Next dependency |
|---|---|---|
| Resend | Google OAuth window remains on `accounts.google.com` sign-in identifier. No Resend session or key exists. | Account owner completes sign-in in that official window; then provider setup and actual email receipt can be tested. |
| EAS Android build | Build `72f19ef4-3cc0-4195-b71c-77fd076371fe` is `IN_PROGRESS`; log endpoint has recent output, but no artifact. | Wait for cloud build result. Existing local APK is available but debug-signed. |
| Razorpay | Explicitly deferred because PAN onboarding is required. | Owner completes PAN onboarding through Razorpay if choosing to resume the payment requirement. |
| Push | The tested account currently has no registered Expo push token. | A supported installed device must register a token; then send and observe an actual push. |
| SMS | TextBee has no configured gateway/API credentials and the test account has no valid recipient. | Authorized gateway/device and recipient setup without carrier cost. |
| WhatsApp Status | No verified free, supported Status publishing path or actual post. | Authorized secondary number and supported capability remain unverified. |

## EAS blocker resolved — 2026-12-26, 09:21 UTC

The EAS build item recorded at 09:15 UTC is resolved. The signed universal preview APK is present at `dist/PUREFLOW-Android-EAS-Preview.apk`, signature and ABIs are verified, and emulator install/launch passed. The remaining phone requirement is specifically for actual push delivery, not APK build or launch.

## WhatsApp Status assessment — 2026-12-26

WAHA currently documents a self-hosted Status API and describes its distribution as free. Its Status endpoints run through WAHA engines that link to WhatsApp. WhatsApp’s own Help Center says unofficial WhatsApp apps and websites are unsupported, violate its Terms, can compromise account privacy, and may result in account restrictions. Meta’s official WhatsApp Business Platform documentation describes supported Business messaging APIs but does not document Status publishing. Because this assignment requires supported and permitted functionality, no WAHA account was linked and no Status was published. This bonus remains unverified and is intentionally not claimed.

Sources checked: WAHA Status API at https://waha.devlike.pro/whatsapp-status/ ; WAHA Core support terms at https://waha.devlike.pro/support-us/ ; WhatsApp guidance on unofficial apps at https://faq.whatsapp.com/1217634902127718/ ; WhatsApp automated-use guidance at https://faq.whatsapp.com/5957850900902049/ ; Meta WhatsApp Business Platform overview at https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/ .

## Current FCM blocker, 2026-12-26

The physical phone signed into the reserved demo customer account and registered a fresh native FCM token after the app-data reset. The one controlled server send was rejected with `messaging/mismatched-credential`. Cloud Resource Manager denied the configured backend credential permission to read the project IAM policy with HTTP 403, so the effective FCM IAM binding could not be independently inspected. No notification reached the device and push delivery remains BLOCKED. No further sends were repeated.

The configured Firebase project and sender ID alignment had passed the existing evidence check, and the installed APK is signed and running. To finish the live delivery check, a Firebase project owner must confirm the backend service account is authorized to send messages for `pureflow-982c2` and that the app token belongs to that same project, then grant the least-privilege FCM send role if it is missing. The credential identity and token are intentionally omitted from this report.

Security note: an intermediate diagnostic screenshot briefly showed a generated reserved-demo password in a form field. The capture was deleted, app data was cleared, and the demo password was rotated and re-encrypted using Windows DPAPI before the latest sign-in. No production or user password was involved.

## Admin account sign-in pending

The confirmed account now exists in Firebase Auth and has a verified `admin: true` custom claim. A password-reset email request was accepted by Firebase. Admin access is not counted as end-to-end verified until the account owner completes the password reset and signs in to the deployed dashboard. No password was stored in project files.

