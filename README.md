# PUREFLOW

Premium water purification commerce in a mobile-first monorepo.

## Workspace

- `mobile/` Expo SDK 58 Android app with Firebase Auth/Firestore wiring, customer and dealer routes, 50-SKU catalog, unique generated product images, product details/zoom, cart, OSM address picker, checkout, orders/cancellation, service, notifications, dark mode, and EAS profiles.
- `admin/` Next.js admin console, live Firestore dashboard, management screens, and trusted server routes for Razorpay and order actions.
- `shared/` typed catalog and domain models.
- `firestore/` security rules, indexes, and emulator rules tests.
- `automation/` n8n daily Instagram workflow and error-handler exports.
- `documentation/` setup, security, integration, and final checklist.

## Quick start

Install Node.js 22.13+ and npm 10+, then run `npm install` from this directory. Copy `.env.example` values into the ignored mobile/admin local environment files as appropriate. Start the app with `npm run mobile` and the portal with `npm run admin:dev`. Without Firebase values, clients intentionally display setup/sign-in guidance and do not show fake orders.

Read [setup and test instructions](documentation/SETUP.md), [implementation notes](documentation/IMPLEMENTATION.md), [final checklist](documentation/FINAL-CHECKLIST.md), [integration status](documentation/INTEGRATION-STATUS.md), [deployment handoff](documentation/DEPLOYMENT.md), [external setup plan](documentation/INTEGRATION-SETUP-PLAN.md), and [automation setup](automation/README.md).

## Latest local verification

- Mobile TypeScript and Expo lint pass. Expo Doctor reports 19/20 on the existing Expo SDK 58 setup. A clean Expo web export passed from a temporary copy outside OneDrive and bundled the app routes and all 50 product images. The original synced-folder export continues to hit Metro `EINVAL` while reading OneDrive cloud-file reparse points.
- Admin lint, production build, and seven unit tests pass.
- Firestore rules pass five Firebase Emulator Suite tests.
- 50 unique product IDs/SKUs each map to a distinct optimized WebP image.
- Live Firebase/Razorpay/FCM/email/Instagram calls, Vercel deployment, EAS build and Android install remain untested because account credentials/device authorization are absent. See the final checklist for exact requirements.




