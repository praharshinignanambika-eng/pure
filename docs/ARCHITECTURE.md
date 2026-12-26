# PUREFLOW architecture

## Runtime components

- `mobile/` is the Expo SDK 58 React Native Android client.
- `admin/` is the Next.js dashboard and server-side API surface.
- `shared/` contains shared product and domain types plus the catalog seed source.
- `firestore/` contains security rules, indexes and emulator tests.
- `automation/` contains n8n workflow exports and integration notes.

Firebase Authentication supplies identity. Firestore stores catalog, user, dealer, order, address, notification and service records. Admin access is checked using server-verified Firebase ID tokens and custom claims. The dashboard subscribes to Firestore snapshots for operational lists. Razorpay secrets remain in server environment variables. The mobile client submits payment evidence to the verification route, which verifies the HMAC before marking payment as verified.

When `EXPO_PUBLIC_API_BASE_URL` is configured, mobile service booking submissions go through `admin/app/api/service/bookings`. The route validates input, uses an idempotency record, creates the booking and in-app notification in a Firestore transaction, then attempts push, email and SMS dispatch. The mobile client retains its existing Firestore submission path when the server API base is not configured.

## Data and trust boundaries

Catalog records are readable by signed-in users. Dealer pricing is isolated in `dealerPricing` and reads are restricted by approved dealer role. Users own their profile, addresses, orders, service bookings and notification read state. Admin mutations require a verified admin claim. Client payment status and privileged roles are not user-writable.

## External providers

FCM delivery currently uses Expo Push service with registered Expo push tokens. Email uses Resend. SMS integration uses TextBee's gateway and reports provider acceptance only. OSM tiles are displayed through the mobile Leaflet WebView. n8n calls configured AI, Cloudinary and Meta APIs. Their live operation depends on credentials and account eligibility documented in `BLOCKERS.md`.

## Known architecture limits

The client-side catalog source is seeded to Firestore with deterministic document IDs. Server checkout validation must be treated as authoritative. Current project has no verified live Firebase project binding or deployed server endpoint in this environment. Client-generated order records should not be used as proof of paid status. Inventory reservation and rollback need live transaction verification before production use.
