# PUREFLOW external integration setup plan

This is the shortest safe sequence for completing the remaining external work. It avoids creating projects before checking for existing ones. No account credentials should be sent in chat.

## 1. One-time CLI authorization

From the repository root, run these sign-ins in order:

```powershell
npx firebase-tools login
npx vercel login
Set-Location mobile
npx eas-cli login
Set-Location ..
```

Finish browser sign-in, OTP, CAPTCHA, or account-owner prompts yourself. After sign-in, I can inspect Firebase/Vercel/EAS project lists and link an existing project before any creation. If there are multiple plausible projects, I will ask you to select the intended one rather than guessing.

## 2. Firebase and Google

**You authorize once** through Firebase CLI. I can then inspect projects, deploy Firestore rules/indexes, configure app registrations where permitted, seed products, create/verify admin claims, and run the live synchronization tests.

**You may need to approve** Firebase project/billing/region choices and Email/Password auth. Do not create a second Firebase project while an existing PUREFLOW project is being checked. If a service account key is required for Vercel/seed scripts, download it only to a private location outside Git. Put it in Vercel’s encrypted server variable `FIREBASE_SERVICE_ACCOUNT_JSON` or a secure local process environment. Never place it in mobile/public variables.

Required public app variables are `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`, and corresponding `NEXT_PUBLIC_FIREBASE_*` values for admin. Android config is handled by `GOOGLE_SERVICES_JSON` as an EAS file-type environment variable or the ignored `mobile/google-services.json` file.

## 3. Vercel and Razorpay

**You authorize once** with Vercel CLI. I can link the existing project, configure monorepo build settings, build, deploy, and verify the URL. Keep shared workspace source enabled for the admin project root.

**You enter provider secrets directly in the Vercel project dashboard** or through a secure local CLI prompt. Do not paste them into chat. Add `FIREBASE_SERVICE_ACCOUNT_JSON`, Razorpay Test Mode `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, and optionally Resend values. After that I can run real checkout tests and verify payment state in Firestore.

## 4. Expo/EAS and Android

**You authorize once** with EAS CLI. I can initialize/link the existing Expo project, confirm the EAS project ID, prepare preview environment values, start the APK build, and verify its artifact. The Android Firebase file should be uploaded to EAS as a secret file variable named `GOOGLE_SERVICES_JSON`, or placed at the ignored local mobile path. Do not commit it.

**A device action is needed only if** an Android phone/emulator is available for install and launch. This machine currently has no Android SDK/ADB or attached device. If you can connect one after build, I can attempt the test, otherwise you install the APK and report whether it opens.

## 5. Email

**You authorize once** by signing in to Resend. I can configure the app-side variable names and test the API response after setup. **You must control the sender domain’s DNS** to add Resend verification records and approve the sender. The API key should be entered directly into Vercel as `RESEND_API_KEY`; use `EMAIL_FROM` with the verified sender.

## 6. Daily Instagram automation

**You authorize or sign in once per provider** in the chosen n8n host, Google Sheets, Google AI provider, Cloudinary, and Meta. I can import and configure the existing workflow using n8n’s credential store, connect the error workflow, manually test the selected row, then activate the daily schedule. The workflow needs a public HTTPS reference photo for each exact SKU. Meta account eligibility, OAuth consent, publishing permissions/review, and any business/account verification require your account-owner approval.

Required n8n values are Google Sheets credential and sheet ID, Gemini key, Cloudinary cloud name and restricted unsigned preset, and Instagram account ID/token. Do not place secrets in the exported JSON. No real post is counted successful unless Meta returns a media ID and Sheets marks the row posted.

## Pause points

I will stop only when the provider requires an account-owner action, CAPTCHA/OTP, permission grant, DNS update, project selection, credential entry, or physical-device interaction. After you complete that specific action, I can resume from the corresponding provider section without repeating earlier setup.
