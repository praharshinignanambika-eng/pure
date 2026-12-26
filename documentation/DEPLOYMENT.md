# PUREFLOW deployment handoff

This file records the prepared deployment steps. No provider is authenticated in the current workspace, so it intentionally contains no production URL or APK link.

## Vercel admin deployment

1. Create or select the Vercel project while signed in. Configure the project Root Directory as `admin`. Keep shared workspace files available to the build by enabling **Include source files outside of the Root Directory in the Build Step**.
2. Use the Next.js framework preset and the root npm workspace lockfile. The production command locally validated is `npm run build --workspace admin` from the monorepo root.
3. Add the variables in Vercel Project Settings → Environment Variables. Set public Firebase values for production and server credentials as encrypted values.

Required admin variables

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_SERVICE_ACCOUNT_JSON` as a server-only secret
- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` as server-only test keys until production approval

Optional notification variables

- `RESEND_API_KEY`
- `EMAIL_FROM` on a verified Resend sender domain

4. From the repository, authenticate and link the project with `npx vercel login`, then `npx vercel link`.
5. Deploy with `npx vercel deploy --prod`.
6. Verify the emitted URL returns the admin app, sign in using a Firebase custom-claim admin, then test products, orders, dealer decisions and service actions against the intended Firebase project. Do not record this deployment as complete until the URL and these checks succeed.

Vercel monorepo guidance explains enabling access to workspace files outside the app Root Directory in its [monorepo FAQ](https://vercel.com/docs/monorepos/monorepo-faq).

## Firebase preparation

- Create the Firebase project, enable Email/Password Authentication, create Firestore in the selected region, and register Android and web apps.
- Put public app values in ignored `mobile/.env` and `admin/.env.local` files using `.env.example` names.
- Put the service account JSON only in Vercel’s encrypted `FIREBASE_SERVICE_ACCOUNT_JSON` setting and in a secure local process environment for one-off seeding/admin-claim tasks.
- Deploy rules and indexes from the repository root with `npx firebase-tools deploy --only firestore:rules,firestore:indexes --project YOUR_FIREBASE_PROJECT_ID` after authenticating Firebase CLI.
- Seed products with `npm run admin:seed:products --workspace admin` only after the service account is configured. Set the admin claim by setting `PUREFLOW_ADMIN_UID` in the local secure environment and running `npm run admin:set-claim --workspace admin`.

Do not put secrets in chat, source code, `.env.example`, build logs, or Git. The Emulator Suite rules tests currently pass 5/5.

## EAS Android preview APK

1. Configure the Firebase Android app with package ID `com.pureflow.watercare`. The existing EAS preview profile builds an APK.
2. Sign in using `npx eas-cli login` from `mobile/`, then initialize/link the project with `npx eas-cli init`. Expo writes the project ID into the app config. Alternatively set `EXPO_PUBLIC_EAS_PROJECT_ID` in EAS project environment variables.
3. Add public Firebase values and the deployed admin API origin (`EXPO_PUBLIC_API_BASE_URL`) to the EAS `preview` environment.
4. Upload `google-services.json` as a **file-type** EAS environment variable named `GOOGLE_SERVICES_JSON`, or use the ignored local `mobile/google-services.json` plus `GOOGLE_SERVICES_JSON=./google-services.json` in `mobile/.env`. `mobile/app.config.js` maps this file to Expo Android config.
5. Start the build with `npx eas-cli build --platform android --profile preview`.
6. After a successful build, install its EAS-provided URL on an Android device, approve notifications/location permission as appropriate, and verify launch, sign-in, map, catalog, cart, checkout, order history, cancellation, and profile. No device/ADB executable is currently available here, so that installation test remains pending.

Expo documents file environment variables for sensitive Android Firebase configuration in its [EAS environment variable management guide](https://docs.expo.dev/eas/environment-variables/manage/).

## API origin and final acceptance flow

Once Vercel deploy succeeds, set `EXPO_PUBLIC_API_BASE_URL` to the verified Vercel origin before building the APK. Use real Firebase customer/dealer/admin accounts and Razorpay Test Mode credentials. Confirm the same Firestore order document ID in the Android order, live admin table, and Firestore. Then update the order from admin and observe the mobile order listener. A payment screenshot alone is not verification; the server signature route and Firestore payment state must both confirm success.
