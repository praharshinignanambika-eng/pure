# PUREFLOW implementation and verification status

## Architecture

`mobile/` is an Expo SDK 58 React Native client. `admin/` is a Next.js app hosting the dashboard and trusted API routes. Both use Firebase Authentication and Firestore. `shared/` contains domain types, `firestore/` contains rules/indexes and emulator tests, and `automation/` contains n8n Instagram workflow exports.

## Implemented in source

- Branded splash, three-step onboarding, email/password authentication, password reset, persistent session wiring, customer/dealer routes and logout.
- Dark theme wiring across the mobile screens, including auth, onboarding, product, cart, checkout, profile and secondary screens.
- 50-product catalog across ten categories, search/filter/sort, product details/zoom, related products and retail/dealer UI. Each SKU has a separate compressed generated WebP asset, loaded through expo-image cache/loading/error behavior.
- Saved addresses, edit/delete/default actions, Leaflet/OpenStreetMap picker, checkout, order history and live Firestore order detail listener.
- Customer cancellation through a trusted API route for unpaid pending-payment orders only. It transactionally updates Firestore and writes a notification. Payment/cancellation policy tests cover allowed and rejected states.
- Service requests/history, notification inbox, dealer application/dashboard source.
- Admin custom-claim gate, live listeners, order/status management, dealer decisions, product/category management, customer list, service desk and notifications.
- Server routes for Razorpay order creation/signature verification, trusted dealer pricing, order status and cancellation, with idempotency protections.
- n8n daily workflow and error workflow exports with product reference image input, AI caption/image nodes, Cloudinary and Instagram publishing nodes.

## Checks actually run

- Mobile `npm run typecheck` passed.
- Mobile `npm run lint` passed.
- `npx expo-doctor` reports 19/20 on Expo SDK 58. The installed Reanimated 4.9.0 and Worklets 0.15.0 support the current React Native 0.88.2 peer range. Expo Doctor’s SDK table expects 4.7.1 / 0.13.3, while installing that older pair caused npm peer-resolution failure. No SDK downgrade or warning suppression was applied.
- `npm ci` and `npx expo export --clear --platform web` passed from a clean temporary copy outside OneDrive and bundled all 50 product image assets. Direct export from the synced workspace can hit Metro `EINVAL` on OneDrive Cloud Files reparse points.
- Admin ESLint and `next build` passed.
- Admin unit tests passed 7/7 across product assets, order policy, payment signature and workflow selection.
- Firestore Emulator Suite rules tests passed 5/5, including a customer push-token update check.
- Workflow JSON exports parse. They have not been imported or run by a live n8n host.

## Not live-tested and external blockers

There is no configured Firebase project/service account in the workspace. Firestore rule behavior was emulator-tested, while live authentication, catalog seeding, checkout persistence, customer/admin order synchronization, dealer approval/wholesale checkout and service synchronization still need a real project test. Razorpay server endpoints have unit coverage for HMAC validation, but no test payment was made because Razorpay test credentials and configured backend are absent.

Push delivery requires Android Firebase configuration, EAS FCM credentials and a supported device. Email requires Resend API key and verified sender domain. Neither delivery was tested. OpenStreetMap web export builds, but map tile/GPS behavior remains untested on Android hardware.

Vercel and EAS CLIs have no authenticated user session. No production URL, APK, install or launch result is available. The exact setup steps are in `documentation/SETUP.md` and `documentation/FINAL-CHECKLIST.md`.

The n8n workflow has no credentials and has not run. A successful Instagram result requires an eligible professional account, authorized Meta app/token, Google Sheets OAuth, AI provider access, Cloudinary configuration and an always-on n8n host. No post is claimed.

## Security decisions

- Signup is customer-only. Admin access uses a server-managed Firebase custom claim.
- Wholesale prices are kept in restricted `dealerPricing` records. Trusted order creation rechecks approved dealer authorization and Firestore prices.
- Client order/payment writes are denied by Firestore rules. Trusted Next.js routes use Firebase Admin and server-only credentials.
- Firebase Spark has no Cloud Functions or Firebase Storage. Trusted operations use Vercel API routes, images use Cloudinary, and push uses Expo Push Service with FCM credentials.

## Risks and limitations

- All 50 local catalog images are unique AI-generated interpretations keyed to catalog SKUs. They are not manufacturer-authenticated photographs or verified depictions of real branded models. Product-owner review is needed before commercial launch.
- OSM pin selection is implemented with a Leaflet WebView. Address text is user-entered and Android GPS behavior needs device testing.
- Razorpay checkout integration is source-implemented but must be validated against Razorpay test mode and the target Android distribution policy.
- npm audit currently reports eight transitive findings. `npm audit fix --force` proposed an Expo downgrade and was not applied. Expo Doctor still reports 19/20 without downgrading SDK 58.
