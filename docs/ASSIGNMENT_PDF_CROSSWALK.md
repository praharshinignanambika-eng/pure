# Official Califnco Round 1 PDF crosswalk

Reviewed the three-page assignment PDF supplied by the user on 2026-12-26 and compared its wording with `REQUIREMENTS_CHECKLIST.md`. This crosswalk follows the PDF's 75-point Android/mobile category, 25-point AI automation category, and 15-point bonus category. Later dated evidence in the checklist supersedes older rows where they conflict.

## Mandatory mobile application, 75 points

| Official criterion | Current status | Evidence and remaining gap |
|---|---|---|
| Customer app with 50+ products, relevant realistic imagery, cart, checkout, order history, service booking, profile, and push notifications | PARTIALLY VERIFIED | 60-product live catalog and unique local image assets are tested. Customer Auth and a physical-device sign-in are live-verified. Service-booking persistence and Admin sync are live-verified. Push token registration is live-verified, but actual push delivery is blocked by `messaging/mismatched-credential`. Full cart-to-order flow and paid checkout are not verified. See `REQUIREMENTS_CHECKLIST.md`, `TEST_REPORT.md`, and `docs/evidence/android-fcm-device-registration.json`. |
| Separate Dealer role, same catalog, lower wholesale price, bulk orders, and order history | PARTIALLY VERIFIED | Dealer approval and authorization boundaries are live-verified. Approved dealer pricing and minimum bulk cart were verified. Dealer bulk checkout and order history are not proven by a paid order. See `docs/evidence/dealer-approval-live-verified.json` and `docs/evidence/live-admin-api-access-check.json`. |
| Admin can view/manage orders, approve/reject dealers, and operate a service desk, with live Vercel deployment | PARTIALLY VERIFIED | Public Admin deployment and live catalog API are verified. Dealer approval and realtime service-booking updates are verified. Full order management with a paid order is deferred. URL: `https://pureflow-admin-six.vercel.app`. |
| Firebase Authentication and Firestore on free Spark plan | VERIFIED FOR AUTH/FIRESTORE; FCM DELIVERY BLOCKED | Firebase CLI session and access to `pureflow-982c2` were reconfirmed. Rules, catalog, service booking, and role boundaries have live evidence. A fresh Android native FCM token was registered. The one controlled send was rejected, so push delivery is not verified. |
| Razorpay Test Mode | DEFERRED | The PDF specifies `rzp_test_` keys and says zero KYC/documents are needed for its test flow. No actual Razorpay transaction or paid order was executed. Existing user direction keeps Razorpay deferred. HMAC signature unit tests do not count as a provider transaction. |
| Free map/address integration | VERIFIED IN PART | OpenStreetMap tiles and manual pin selection have prior device/emulator evidence. Full checkout address persistence is not included in this latest physical-device retest. |
| Email and SMS notifications | NOT LIVE-VERIFIED | Tests cover dispatch code paths, but no received email or SMS has been evidenced. Provider/gateway configuration remains incomplete. |

## Mandatory AI automation, 25 points

| Official criterion | Current status | Evidence and remaining gap |
|---|---|---|
| Daily workflow runs without manual input | VERIFIED | Active n8n production workflow has a genuine scheduled execution and the daily 09:00 Asia/Kolkata schedule. Preserve `docs/evidence/instagram-scheduled-run-latest.json` and `docs/evidence/n8n-daily-schedule-restored-verified.json`. Local host uptime is required. |
| AI-generated product image in the Instagram post | VERIFIED | A scheduled run generated a product-specific image, uploaded it to public Vercel Blob hosting, and published it. See `docs/evidence/instagram-published-post-verified.json`. |
| AI-generated caption and hashtags | VERIFIED | The scheduled publication record and actual Instagram post contain the generated product caption and hashtags. Post: `https://www.instagram.com/p/DhZ4rzBlVvm/`. |

## Bonuses, 15 points

| Official criterion | Current status | Evidence and remaining gap |
|---|---|---|
| WhatsApp Status through WAHA, free local deployment, secondary number | NOT VERIFIED | No supported, permitted zero-cost Status publication has been demonstrated. Do not claim the +10 points. |
| App polish with animations, image zoom/lightbox, referrals, and dark mode | PARTIALLY VERIFIED | Dark mode persistence, image zoom/lightbox, animations, and referral code/API behavior have implementation or test evidence. A complete physical-device review of every polish item remains incomplete. |

## Recording and submission requirements

The official PDF asks for a live recording targeting about 2:40 and no longer than 3:00. It requires a side-by-side phone/Admin/Firestore overview, customer/catalog/product polish, map address, actual Razorpay test payment, uncut live order synchronization with matching ID, just-arrived email/SMS/push, dealer approval and bulk order, and an n8n scheduled run followed by the real Instagram post. The PDF explicitly says screenshots or presentations do not replace the live demonstration and requires a viewable recording link. Google Drive files must be accessible to anyone with the link.

The recording cannot be marked compliant while Razorpay payment and paid-order synchronization, and actual push/email/SMS receipt, remain unverified. No final submission has been made.

## Rubric posture

The workflow, generated image, and generated caption/hashtags have actual scheduled-publication evidence. Mobile, Firebase/FCM, payment, notification, and bonus categories retain the partial, blocked, or deferred status above. No final numerical score is claimed. Older dated checklist entries remain for audit history, with the latest dated entries taking precedence.
