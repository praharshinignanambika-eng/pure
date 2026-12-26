# PUREFLOW final delivery checklist

Status is based on checks run in this workspace on 2026-12-25. Local compilation and emulator tests do not imply live third-party service validation.

## A. Implemented and tested locally

- [x] Expo SDK 58 app with branded splash, onboarding, Firebase auth screens/session wiring, customer and dealer flows, and persisted preferences.
- [x] Dark-mode palette is wired through the mobile route screens, including auth, onboarding, catalog, product, cart, checkout, address, orders, profile, service, dealer, notifications, and utility screens.
- [x] Catalog contains 50 distinct IDs and SKUs across ten categories. Every seeded SKU has a distinct local generated WebP image. `expo-image` memory/disk caching, loading transition, and error fallback are in place.
- [x] Product search/filter/sort, details/lightbox, cart, address CRUD/default, OpenStreetMap web picker, checkout UI, order history/live tracking, service booking/history, notification inbox, and dealer application/dashboard source.
- [x] Eligible customer cancellation is implemented through a server-authorized route. Only unpaid `pending_payment` orders can be cancelled. It updates Firestore transactionally and creates a notification. Ineligible orders are rejected. Unit policy tests pass.
- [x] Admin custom-claim gate, live Firestore listeners, product/category management, orders/status updates, dealer decisions, customer list, service desk, and notification view.
- [x] Server-side Razorpay order creation and HMAC signature verification helpers, role-derived price checks, duplicate/idempotency protections, and payment/cancellation policies.
- [x] Firestore rules pass five emulator tests for customer boundaries, dealer pricing, order ownership, service writes, and notification updates.
- [x] Admin lint and optimized Next.js production build pass. Seven unit tests pass, including catalog/image integrity, payment signature, and order policy.
- [x] Mobile `tsc --noEmit` and Expo lint pass. Expo Doctor reports 19/20 while retaining Expo SDK 58. The installed Reanimated/Worklets pair matches React Native 0.88.2 peer ranges, while the SDK Doctor table expects an older pair. A fresh `npm ci` and Expo web export passed from a temporary copy outside OneDrive and bundled all 50 product images.
- [x] n8n workflow and error workflow exports parse as JSON. Workflow source contains a daily schedule, sheet queue/idempotency state, tested Gemini caption model URL, image generation, Cloudinary, and Instagram Login API nodes. No live execution is claimed.

## B. Implemented but waiting for external credentials or device access

- [ ] Live Firebase Auth/Firestore catalog, checkout, cancellation, order updates, dealer approval/wholesale order, and service synchronization. No Firebase project config or service account is present.
- [ ] Razorpay test payment and callback verification against Razorpay. Test credentials and a reachable configured backend are absent.
- [ ] Android GPS permission, map tiles and address selection on device. The OSM picker compiles, but native device behavior was not exercised.
- [ ] FCM push delivery. Android Firebase config, EAS FCM credentials, and supported device are absent.
- [ ] Email delivery. Resend configuration requires an API key and verified sender domain.
- [ ] n8n model calls, reference-image generation, Cloudinary public URL check, Instagram publication, and execution history. Credentials/host are absent and the workflow has not been imported or run.
- [ ] Vercel production deployment and URL. Vercel CLI has no authenticated session.
- [ ] EAS APK build and Android installation/launch. EAS CLI has no authenticated session and no device/ADB verification is available.

## C. External account setup still required

- [ ] Firebase project: enable Email/Password auth, create Firestore, register Android app, provide client config and server service account. Deploy `firestore/firestore.rules` and indexes.
- [ ] Razorpay Test Mode key ID and secret.
- [ ] Vercel login/project authorization and production environment variables.
- [ ] Expo/EAS account login, project ID, and Android build credentials.
- [ ] Resend API key and verified sender domain if email delivery is required.
- [ ] Always-on n8n host, Google Sheets OAuth, Google AI key/model access, Cloudinary cloud and upload preset.
- [ ] Eligible Instagram professional account, linked Meta app, publishing permissions/review if required, and account access token/ID.

## D. Limitations and product review

- [ ] The 50 unique catalog pictures are AI-generated interpretations for the supplied product categories/names. They are distinct and SKU-assigned, but are not manufacturer-authenticated photos or verified renderings of real branded models. Review before commercial claims or launch.
- [ ] Expo Doctor's one remaining warning is the SDK package-version table mismatch for Reanimated/Worklets. The installed versions are retained because they match React Native's declared peer compatibility. No warning suppression or SDK downgrade was used.
- [ ] Running Expo export directly from the synced workspace can still hit Metro `EINVAL` on OneDrive Cloud Files reparse-point files. The same source exported successfully from a fresh temporary copy outside the synced folder, isolating the issue to the workspace filesystem path.
- [ ] External end-to-end acceptance flow remains unverified until accounts are configured: mobile paid order → same Firestore/admin order ID → admin update → mobile live update/cancellation; dealer approval and wholesale bulk checkout; service booking; payment, notifications and Instagram post.
- [ ] No Vercel URL or APK is available yet. No successful payment, push/email, Instagram publication, or native install is claimed.

## Credentials stay out of source control

Use [the provider-by-provider setup plan](INTEGRATION-SETUP-PLAN.md) for the minimum manual actions and `.env.example` for variable names. Firebase client values go in ignored local environment files. Server credentials, Razorpay secrets, and Resend key belong in Vercel environment settings. Google, Meta, and Cloudinary credentials belong in n8n credentials or host variables. Place `google-services.json` at the ignored mobile path required by the app configuration. Never commit secrets.


