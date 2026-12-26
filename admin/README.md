# PUREFLOW Admin

Next.js admin console and trusted server routes for orders, dealer pricing, catalog changes, service requests, and Razorpay signature verification.

Start from the monorepo root with `npm run admin:dev`. Set `admin/.env.local` using the public Firebase variables in the root `.env.example`, then configure server-only service account and Razorpay values in the trusted deployment environment.

For Firebase bootstrap, test checkout, and deployment instructions, see `../documentation/SETUP.md`.
