# PUREFLOW integration status

Last checked in the current workspace on 2026-12-25. Local tests and Firebase emulator results are separated from live provider/device results.

| Requirement | Status | Evidence / next step |
|---|---|---|
| Expo SDK 58 and Android config | LOCALLY TESTED WITH WARNING | Mobile `tsc --noEmit` and Expo lint pass. Expo Doctor is 19/20 because its SDK package table expects Reanimated 4.7.1 / Worklets 0.13.3, while installed 4.9.0 / 0.15.0 match the React Native 0.88.2 peer ranges. Package `com.pureflow.watercare`. `app.config.js` maps EAS project ID and Google services file variables. |
| Mobile auth, catalog, cart, address, order and profile code | IMPLEMENTED, LOCALLY BUILD-TESTED | Firebase-backed source exists. A fresh install and Expo web export passed from a temporary copy outside OneDrive. Direct export from the synced workspace can hit Metro `EINVAL` on OneDrive reparse points. Live auth and Android navigation are untested without Firebase config/device. |
| Unique product imagery | LOCALLY TESTED | 50 catalog IDs/SKUs map to distinct optimized generated assets. Images are not authenticated product/manufacturer photographs. |
| Firebase security rules | LOCALLY TESTED | Firebase Emulator Suite passes 5/5 tests, including owner reads, dealer price isolation, no self-promotion, client order-write denial, notification read updates, and allowed push-token update. |
| Live Firebase Auth/Firestore | BLOCKED | No Firebase project ID/config or service account was supplied. Live catalog, order, dealer, service and synchronization tests need project setup and deployment of rules/indexes. |
| Customer ↔ admin real-time order flow | IMPLEMENTED, BLOCKED FOR LIVE TEST | Customer order listener and admin Firestore listeners use Firestore. No real order can be created until Firebase and Razorpay are configured. |
| Dealer/admin authorization | LOCALLY TESTED | Unit policy and rules emulator tests pass. Actual approval and wholesale order require real accounts/project. |
| Razorpay server order/signature | LOCALLY TESTED, BLOCKED FOR PROVIDER TEST | HMAC test passes. Razorpay API order creation/payment callbacks were not called because test credentials are absent. |
| OpenStreetMap picker | IMPLEMENTED, BLOCKED FOR DEVICE TEST | Leaflet map pin and GPS error/denial/network feedback are present. Android WebView permissions, tiles, and GPS need a device run. |
| Push token and notifications | IMPLEMENTED, BLOCKED FOR DELIVERY TEST | Token registration and Expo push route exist. Android Firebase file, EAS project and FCM credentials/device test are absent. Firestore rules now permit customer push-token updates without role changes. |
| Email via Resend | IMPLEMENTED, BLOCKED FOR DELIVERY TEST | Route returns provider status and avoids logging provider response bodies. No Resend key or verified sender is present. |
| n8n Instagram workflow | LOCALLY TESTED, BLOCKED FOR LIVE RUN | Both workflow exports parse and the daily pipeline, Gemini caption model and queue selector are tested. No n8n, Sheets, AI, Cloudinary or Meta credentials. No post claimed. The workflow uses Instagram Login (`graph.instagram.com`) and needs eligible account authorization and permissions. |
| Vercel dashboard | BUILD TESTED, BLOCKED FOR DEPLOYMENT | Admin lint and production build pass. Vercel CLI is logged out. No deployment URL exists. |
| Android APK | BUILD CONFIG PREPARED, BLOCKED FOR BUILD | Preview APK profile and dynamic Firebase/EAS config are present. EAS CLI is logged out. No APK URL exists. |
| Android install/launch | BLOCKED | No APK or `adb` executable/device available. |

## Missing external setup

Use provider dashboards and ignored local/EAS environment settings. Do not paste credentials into this document or chat.

- Firebase project: Email/Password auth, Firestore, Android app registration, web app config, rules/index deployment, server service account.
- Razorpay: test key ID and secret.
- Vercel: project access, encrypted environment values, authenticated CLI.
- Expo/EAS: account, linked project ID, file-type `GOOGLE_SERVICES_JSON`, FCM v1 credentials and authenticated CLI.
- Resend: API key and verified sender address/domain.
- Automation: persistent n8n host, Google Sheets OAuth, Google AI provider key/model availability, Cloudinary cloud/preset, eligible Meta professional account/app/permissions/token.

## Local checks most recently verified

- Mobile `npm run typecheck --workspace mobile` and `npm run lint --workspace mobile` pass.
- Expo Doctor 19/20, Expo SDK 58 preserved.
- Admin lint and Next production build pass.
- Admin unit tests pass 7/7, including workflow queue/model assertions.
- Firestore emulator tests pass 5/5.
- Both n8n JSON files parse. `npm ls` confirms the installed Reanimated/Worklets pair is internally valid. A fresh clean install and web export succeeded from a temporary source copy outside OneDrive, bundling 50 product images. Export directly from the OneDrive workspace can still fail on Cloud Files reparse-point reads.

