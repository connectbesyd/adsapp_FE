# Frontend gaps against the API — product spec (10 Dec 2026)

Written by the product designer for the frontend developer. Read-only review: no code was changed.

**Sources.** Backend controllers in `addsapp_BE/apps/api/src/modules/*`, shared schemas in `addsapp_BE/packages/shared/src/*`, backend `CLAUDE.md` rules 1–22, `docs/PRD.md`, `audit-plan/LAUNCH-TODO-2026-12-10.md` §3. Where these disagree, the owner's decisions (memory notes) win: appointments = token sessions + 10 admin-priced packages; places by pincode, no service areas; share has no count; phone OTP by WhatsApp; staff = login ID + password; AI Poster Studio is Stage 2; the server decides every rule.

**Ground rules for every screen below**
- The server decides. Use the `@adsapp/shared` zod schemas only for instant field feedback, then always submit. Show `VALIDATION_FAILED` issues on their fields (`applyServerError` in `apps/web/src/lib/forms.ts`). Buttons, limits and badges come from server fields (`nextStatuses`, `canCancel`, `usage`, `buyable`, `open`/`reason`, `canPost`). Never copy a rule into the frontend. Treat the `*_LIMITS` constants as hints for `maxLength` and nothing more.
- Every list that has `page`/`hasMore` or `cursor`/`nextCursor` must page, using "Load more" or infinite scroll. Never read only page 1.
- Every screen needs loading, empty and error states, works at 360 px, and has tap targets of at least 44 px.
- Actions that need a login call `requireLogin()` and come back to the same screen.
- If a code has no specific copy below, show the server's `message`. The backend writes those messages for users. `packages/api/src/messages.ts` is the single place for default copy, so add every new code there.
- Shares are never counted. Never send `share` to `/track`.

---

## 1. Gap table

Status: **missing** = no screen or call; **partial** = some of it exists; **broken** = it exists but is wrong against the API.
Priority: **P0** = blocks the Kerala launch; **P1** = needed soon after, or behind a switch that is off; **P2** = later.

| # | Feature | App | Backend routes | FE status | Priority |
|---|---|---|---|---|---|
| 1 | Turnstile captcha on public code sends (`CAPTCHA_REQUIRED`) | web customer + web shop sign-up | `POST /auth/otp/send`, `/auth/owner/signup/phone`, `/email` (auth.controller.ts:43-63, owner-signup.controller.ts:34-77) | missing (only the admin app has `turnstile.tsx`) | **P0** |
| 2 | Location without GPS: place/pincode search, map pin, GPS accuracy | web customer, shop wizard, event/video posting | `GET /browse/places?q=` (places.controller.ts:33); Google Maps JS in the browser | partial: GPS only. Search input disabled without a Maps key; wizard is GPS-only (`features/shop-setup/wizard-steps.tsx:135-172`) | **P0** |
| 3 | Places browse: chips of nearby places, search by name/pincode | web customer | `GET /browse/places?lat&lng` / `?q` | missing | **P0** |
| 4 | Appointments, customer: availability, book token, my appointments, cancel | web customer | `GET /browse/shops/:slug/appointments`, `POST /appointments`, `GET /me/appointments[/:id]`, `POST /me/appointments/:id/cancel` (appointments.controller.ts:94-169) | missing; shop page ignores `takesAppointments` | **P0** |
| 5 | Appointments, shop: token board, walk-ins, approve, close day, sessions, settings | web shop | `/shop/appointments*` (appointments.controller.ts:175-290) | missing | **P0** |
| 6 | WhatsApp order alerts: settings, number verify, credits, history, recharge | web shop | `/shop/whatsapp*` (whatsapp.controller.ts:43-150) | missing | **P0** |
| 7 | WhatsApp credit packs editor | admin | `GET/POST/PATCH /admin/whatsapp/packs` (admin-whatsapp.controller.ts:53-88) | missing (packs are priced 0, so nothing can be sold until this exists) | **P0** |
| 8 | Area banners, owner (Premium) | web shop | `/shop/banners*` (banners.controller.ts:64-125) + `POST /shop/uploads {kind:'area_banner'}` | missing (the customer carousel exists) | **P0** |
| 9 | Banner review queue | admin | `GET /admin/banners[/:id]`, `POST /admin/banners/:id/action` (banners.controller.ts:127-165) | missing: no banner can ever go live without it | **P0** |
| 10 | Paged owner lists: items and offers | web shop | `GET /shop/items?page=`, `GET /shop/offers?page=` (items.controller.ts:50-62, offers.controller.ts:44) | **broken**: only page 1 (50) is read (`queries/shop.ts:171,204`) | **P0** |
| 11 | Events: feed, event page, post (paid), my events, invoice | web customer | `GET /browse/events[/:id]`, `/events*`, `/events/pricing`, `/events/:id/checkout[/verify]` | missing | **P0** (PRD U-30–U-33) |
| 12 | Event moderation queue | admin | `GET /admin/moderation/events`, `POST …/:eventId/resolve` (event-moderation.controller.ts:37-70) | missing | **P0** |
| 13 | Videos: feed, player, post, my videos | web customer | `GET /browse/videos[/:id]`, `/browse/shops/:slug/videos`, `/videos*` (videos.controller.ts:99-243) | missing | **P0** (PRD U-24–U-27) |
| 14 | Shop videos (S-20) | web shop | `/shop/videos*` (videos.controller.ts:163-205) | missing | **P0** |
| 15 | Video moderation queue | admin | `/admin/moderation/videos*` (videos.controller.ts:246-293) | missing | **P0** |
| 16 | Likes on offers | web customer | `PUT/DELETE /offers/:id/like` (likes.controller.ts:31-50) | partial: uncommitted work in progress (`components/like-button.tsx`, `queries/actions.ts:108`) | **P0** |
| 17 | Likes on events | web customer | `PUT/DELETE /events/:id/like` | missing (comes with #11) | **P0** |
| 18 | Report sheet for events, videos, reel requests | web customer | `POST /reports` with `targetType` event/video/reel_request | **broken**: reasons hard-coded to the shop list (`features/report/report-sheet.tsx:14-22`) | **P0** |
| 19 | Web push (FCM) | web customer + shop | `POST /notifications/push-tokens`, `/push-tokens/remove` (notifications.controller.ts:68-90) | missing (no Firebase, no service worker) | **P0** for shops (new orders/tokens); P1 for customers |
| 20 | Error copy out of date | both apps | — | **broken** (see §3) | **P0** |
| 21 | Shop page: tagged events, shop videos, "Book a token" | web customer | `publicShopSchema.events`, `.takesAppointments`; `GET /browse/shops/:slug/videos` | missing | **P0** |
| 22 | Reel-request reports in the shop moderation queue | admin | `POST /admin/moderation/reel-requests/:id/remove` (reel-requests.controller.ts:187-203) | **broken**: `remove_content` would send `type:'reel_request'` (`moderation-view.tsx:71,156`) | P1 (switch off) |
| 23 | Shop WhatsApp card + credit adjust | admin shop detail | `GET /admin/shops/:id/whatsapp`, `POST …/whatsapp/adjust` | missing | P1 |
| 24 | Admin bell (manager alerts: 3rd reporter, code spikes) | admin | `GET /notifications`, `/unread-count`, `/read` (allows admin roles) | missing | P1 |
| 25 | Creator programme stage 1: apply, status, dashboard, profile, public creator page | web customer | `/me/creator*`, `/creator/*`, `/creators/:id[/videos]` (creators.controller.ts:87-185) | missing | P1 (`creatorsEnabled` off) |
| 26 | Creator applications + directory | admin | `/admin/creators*` (creators.controller.ts:189-292) | missing | P1 |
| 27 | Creator codes + coins: `/c/:code`, enter code, coins wallet | web customer | `GET /c/:code`, `GET/POST /me/creator-code`, `GET /me/coins` (coins.controller.ts:63-120) | missing | P1 (`creatorCodesEnabled` off) |
| 28 | Code sign-ups + void, coins held | admin | `GET /admin/creator-codes/:id/signups`, `POST …/void`, `GET /admin/coins` (coins.controller.ts:122-153) | missing | P1 |
| 29 | Reel requests, shop side | web shop | `/shop/reel-requests*` (reel-requests.controller.ts:69-145) | missing | P1 (`reelRequestsEnabled` off) |
| 30 | Reel requests, creator side | web customer | `/creator/reel-requests*` (reel-requests.controller.ts:150-183) | missing | P1 |
| 31 | Approvals: `SUBSCRIPTION_CHANGED` | admin | `POST /admin/approvals/:id/approve` | partial: generic toast, no refresh | P1 |
| 32 | Malayalam text | both | — | missing | open question (§4) |

Already in place (checked, no work needed): admin package editor with `whatsappCreditsMonthly`, `maxShopVideos`, `maxItemsPerShop`, `bannerReachKm`, `placeMinShops` and all creator settings (`features/setup/plans-view.tsx`); the admin shop filters for pincode/district/`pincodeSuspect` (`features/shops/shops-views.tsx:80-134`); billing on one package with `subscribe { package }` (`queries/shop.ts:283`); offer form sending `images` (`features/offers/offer-form.tsx:85`); feed `sort=popular`; public shop items paging (`itemsHasMore` plus `/browse/shops/:slug/items`); OTP `channel: 'whatsapp'`; admin payments with a null shop (`money-views.tsx:278-288`).

---

## 2. Buildable specs

Route names follow the deep links the backend already puts in notifications and push, so tapping a notification must land on these exact paths: `/appointments/:id`, `/shop/appointments?date=`, `/events/:id`, `/events/mine`, `/videos/mine`, `/profile/coins`, `/profile/creator`, `/creator`, `/shop/whatsapp`, `/shop/banners`, `/shop/reel-requests`, `/c/:code`. Admin: `/moderation?shop=`, `/moderation/events?event=`, `/moderation/videos?video=`, `/creators/codes/:codeId/signups`.

### 2.1 Turnstile on public code sends (P0)

**Why P0.** Indian carriers put thousands of users behind one IPv4 address (CGNAT). Once an IP or network has sent many codes, the API answers `403 CAPTCHA_REQUIRED { siteKey }` (auth.controller.ts:49). Today the web app shows that as a dead-end error, so whole carriers or college Wi-Fi networks would be unable to log in.

- **Where:** the login sheet (`features/auth/login-flow.tsx`), the owner sign-up phone and email steps (`/shop/signup`), and the profile contact change if it calls a public send.
- **Flow:** send the code → on `CAPTCHA_REQUIRED`, show the Turnstile widget with `details.siteKey` (reuse `apps/admin/src/features/auth/turnstile.tsx`) → when it solves, **resend the same body plus `captchaToken`**. Load the widget only when asked, never upfront.
- **Errors:** `CAPTCHA_REQUIRED` again (token expired) → reset the widget. `RATE_LIMITED { retryAfter }` → "Too many tries. Try again in N minutes." `WHATSAPP_UNAVAILABLE` → offer email (already handled).

### 2.2 Location without GPS + places (P0)

**Customer location sheet** (`features/location/location-sheet.tsx`):

1. **Use my location (GPS).** Read `coords.accuracy`. If it is above about 500 m, keep the result but say "Location is approximate. Pick your area below for better results." This is a UX hint only; the server checks nothing here.
2. **Search area or PIN code.** This works *without* a Google key: `GET /browse/places?q=<text>` (min 2 chars, debounce 300 ms) returns `items: Place[]` with `{pincode, name, district, state, lat, lng, radiusKm, shopCount, distanceKm}`. Show "Edappally, Ernakulam · 682024 · 142 shops" (use `placeLabel()` from shared). Picking one calls `locationStore.setLocation({lat, lng, label: placeLabel(p), source:'search'})` **and** `setRadius(p.radiusKm)`.
   - With a Maps key, also show Google Places autocomplete results under a "Addresses" heading, with `source:'search'`.
3. **Drop a pin on a map** (Google Maps JS, only when `env.googleMapsKey` is set) → `source:'pin'`.
4. Saved locations (exists).
- **Empty search:** "No places with shops match. Try a nearby town or your PIN code."
- **Note:** `q` only searches *places*, meaning pincodes that have live shops (places.service.ts:152-167). A pincode with no shops cannot be found. See the open question in §4.

**Place chips on Home and Shops** (U-38): when a location is set, call `GET /browse/places?lat&lng` once per location (cache 10 min). Show up to 12 chips "Edappally · 142". A tap sets the location and radius as above and keeps the user on the page. Hide the row when `items` is empty: the server applies `placeMinShops` (default 10), so the frontend never filters.

**Shop wizard location step** (`wizard-steps.tsx`, rule 3):
- Add **map + draggable pin** when the Maps key exists. Add a **"Search the place"** box that uses `GET /browse/places?q=` to centre the map. Keep "Use GPS at the shop".
- Show GPS accuracy. When `accuracy > 100 m`, say "Your pin may be off by about N m. Drag it onto your shop."
- Errors from `PUT /shop/location`: `VALIDATION_FAILED` on `pincode` → "We don't know this PIN code. Check it." `OUTSIDE_SERVICE_AREA` → "This pin is outside India. Move it onto your shop." (new copy, see §3).
- Without a Maps key the owner can only use GPS at the shop. That is acceptable for launch only if the key is set. **Treat the Maps key as a launch dependency.**

**Event and video posting** (2.6, 2.7) reuse the same picker as a component (`<PlacePicker>` returning `{lat, lng, placeName}`).

### 2.3 Appointments — customer (P0)

Rules: backend rule 17 and `packages/shared/src/appointments.ts`. Logged-in `user` or `owner` only. Staff sessions can't book.

**Entry.** On the public shop page, show a **"Book a token"** button when `shop.takesAppointments` is true. Otherwise show nothing. → route `/s/[slug]/book`.

**`/s/[slug]/book`** (public to view; booking needs login)
- `GET /browse/shops/:slug/appointments?date=YYYY-MM-DD` (date optional, default today; `Cache-Control: no-store`, so never cache it client-side for more than a few seconds).
- Response `appointmentAvailabilitySchema`: `open`, `reason` (`package|off|no_sessions|shop_not_live`), `openTill` ("Bookings open till Fri 19 Dec"), `days[] {date, bookable}`, `date`, `sessions[] {start, end, minutes, firstToken, lastToken, tokensLeft, state: open|full|closed|over}`.
- UI: a day strip from `days` with non-bookable days greyed but tappable to view. Sessions are cards "9:00–11:00 AM · 7 tokens left". The button is enabled only when `state==='open'`. `full` → "Full, try the next session". `closed` → "Closed today". `over` → "Over".
- `open=false`: "{shop} isn't taking bookings right now." Never show the reason codes to customers.
- **Book sheet:** name (prefilled from profile, 2–60), phone (prefilled; it may be someone else's), Submit → `POST /appointments {shopId, date, sessionStart, name, phone}`.
- **Success** (`customerAppointmentSchema`): a big token `token` ("#13" or "E2"), the window "Come between 9:45 and 10:30 AM" from `window.from/to`. **Never show an exact time.** Status `confirmed` → "Confirmed"; `pending` → "Waiting for the shop to approve". Link to `/appointments/:id`.
- **Errors:**
  - `APPOINTMENTS_UNAVAILABLE {reason}` (409): server message, then refetch.
  - `SESSION_FULL` (409): "That session just filled up. Pick another." Refetch.
  - `SESSION_UNAVAILABLE {reason: closed|over|no_session|outside_window}`: server message, refetch.
  - `APPOINTMENT_LIMIT {limit, scope}`: `day` → "You can hold {limit} tokens at this shop on one day."; `shop` → "You already hold {limit} upcoming tokens here. Cancel one to book another." Link to My appointments.
  - `OWN_SHOP_APPOINTMENT` (403): "You can't book at your own shop."
  - `RATE_LIMITED` (10 bookings/hour): standard.
  - `VALIDATION_FAILED` on `phone`/`name`: field errors.

**`/appointments`** (login; in the Profile menu and the side nav as "Appointments")
- Tabs Upcoming / Past → `GET /me/appointments?when=upcoming|past&cursor=&limit=20`. Page with `nextCursor`.
- Row: shop name, date, token, window, status badge (pending, confirmed, completed, no_show = "Missed", cancelled, rejected).
- Empty state: "No upcoming tokens. Shops that take bookings show 'Book a token'."

**`/appointments/[id]`** (the notification target)
- `GET /me/appointments/:id`. Show token, window, session, status, `reason` when cancelled or rejected (with `cancelledBy`: "Cancelled by the shop: …"), and a WhatsApp button to `shop.whatsapp`.
- **Cancel** shows only when `canCancel`. Optional reason (3–200) → `POST /me/appointments/:id/cancel {reason?}`. `APPOINTMENT_STATE_INVALID` → "This booking can no longer be cancelled." Refetch.

### 2.4 Appointments — shop (P0)

**Nav:** "Appointments" (icon CalendarClock) for `shopRoleCan(role, HANDLE_APPOINTMENTS)`, so owner and staff both see it. Badge = `pending` from the day response. Add it to the phone tabs for shops with an Appointments package. The owner shop schema has no appointments flag, so see §4.

**`/shop/appointments?date=`** — token board (owner + staff)
- `GET /shop/appointments?date=` → `{date, sessions[], pending}`. Each session has `start, end, minutes, firstToken, lastToken, tokensLeft, closed, closedReason, appointments[]`. Each appointment has `token, expectedAt (exact time, shop only), window, name, phone, source online|offline, status, reason, nextStatuses`.
- Day picker (prev/next, today). Poll every 30 s while the page is visible (new bookings arrive; push also invalidates it).
- Per token row: token, exact time, name, a phone tap-to-call, source badge, and status. **Action buttons come only from `nextStatuses`**:
  - `confirmed` = "Approve"
  - `rejected` = "Reject" (reason required, 3–200, shown to the customer)
  - `completed` = "Done"
  - `no_show` = "Didn't come"
  - `cancelled` = "Cancel" (reason required)
  - → `POST /shop/appointments/:id/status {status, reason?}`. On `APPOINTMENT_STATE_INVALID {status, allowed}` show "This booking already changed" and refetch.
- **Add walk-in** per session → sheet name (required), phone (optional) → `POST /shop/appointments {date, sessionStart, name, phone?}`. On `SESSION_FULL {canAddExtra:true}` ask "All tokens are taken. Give an extra token (E1, E2…)?" and resend with `extra:true`. `SESSION_UNAVAILABLE {reason}` → server message.
- **Close session / Close day** (reason required: "Customers get this message") → `POST /shop/appointments/close {date, sessionStart?, reason}`. Confirm first: "{n} tokens will be cancelled and customers told." **Reopen** → `POST /shop/appointments/reopen {date, sessionStart?}`. The note says "Cancelled tokens stay cancelled."
- Empty: "No sessions on this day. Set your sessions in Settings."
- If the settings call returns `reason:'package'`, show the upsell instead of the board (see Settings).

**`/shop/appointments/settings`**
- `GET /shop/appointments/settings` → `{enabled, autoApprove, windowMode days|month_end, daysAhead, schedule{mon..sun: [{start,end,minutes}]}, open, reason, packageActiveUntil, frozenDates[]}`.
- **Status banner from `open`/`reason`:**
  - `package` → "Token booking comes with packages that include Appointments." Owner: button to `/shop/billing`. Staff: "Ask the owner."
  - `off` → "Bookings are off."
  - `no_sessions` → "Add at least one session."
  - `shop_not_live` → "Customers can book once your shop is live."
- **Booking settings (owner only):** switches for bookings on and auto-approve, plus the window (next N days, 1–30, or "until month end") → `PUT /shop/appointments/settings` (partial body). Staff see these read-only: the API answers FORBIDDEN because the route needs `MANAGE_PROFILE`. Hide the controls with `role==='staff'` but still handle the error. `APPOINTMENTS_UNAVAILABLE {reason:'package'}` → upsell.
- **Weekly sessions (owner + staff):** per weekday, up to 4 sessions with start, end (24-h `HH:MM`, a time picker shown as AM/PM) and minutes per person (2–240). Show a live preview using shared `planDaySessions()`: "9:00–11:00 · 6 min · tokens #1–#20". "Copy Monday to all days". → `PUT /shop/appointments/schedule {schedule}`. Map `VALIDATION_FAILED` paths like `schedule.mon.1.end` and "Sessions overlap" onto the right rows.
- When `frozenDates` is non-empty: "These days already have bookings and keep their old sessions: 12 Dec, 13 Dec."

### 2.5 WhatsApp order alerts (P0)

Backend rule 20. Owner only: settings need `MANAGE_PROFILE`, money needs `MANAGE_BILLING`. Neither is a staff permission.

**Nav:** "WhatsApp alerts" (owner) → `/shop/whatsapp`. Also add a card on the Delivery page and the dashboard home: "Get every order on WhatsApp".

**`/shop/whatsapp`**
- `GET /shop/whatsapp` → `{available, enabled, alertNumber, verifiedAt, suggestedNumber, deliveryActive, credits{planAllowance, planUsed, planLeft, paid, total, month}, pausedReason}`.
- **Status line from `pausedReason`:**
  - `null` → green "Alerts are on: orders go to +91 98…".
  - `unavailable` → "WhatsApp alerts aren't available yet." Disable everything else.
  - `off` → "Alerts are off."
  - `no_number` → "Verify a number to get alerts."
  - `no_credits` → "No credits left. Orders still come in, but without WhatsApp." with a Recharge button.
- If `!deliveryActive`: "Alerts are for home-delivery orders. They come with packages that include Delivery." with a link to billing. The number and recharge stay usable; the server decides.
- **Alert number:** prefill `suggestedNumber`. "Send code" → `POST /shop/whatsapp/number {phone}` → OTP sheet (reuse the login OTP input, with `resendIn` from the response) → `POST /shop/whatsapp/number/verify {phone, code}`. On success alerts switch on; refetch.
  - Errors: `WHATSAPP_UNAVAILABLE`; `OTP_LOCKED`; `RATE_LIMITED` (5 codes/day per shop) → "You've asked for too many codes today. Try tomorrow."; `VALIDATION_FAILED` on `phone` → "WhatsApp can't reach this number."; `OTP_INVALID` / `OTP_EXPIRED` / `OTP_TOO_MANY_ATTEMPTS` use the existing copy.
- **On/off switch** → `PUT /shop/whatsapp {enabled}`. `WHATSAPP_NUMBER_NOT_VERIFIED` → open the verify step. `WHATSAPP_UNAVAILABLE` → message.
- **Credits card:** "This month (Dec): {planLeft} of {planAllowance} from your package" plus "Bought: {paid} (never expire)". Total is big. Text: "1 order alert = 1 credit. Package credits are used first and reset on the 1st."
- **Recharge:** `GET /shop/whatsapp/packs` → `packs[] {code, name, credits, price, priceWithGst, buyable}`. Show only what comes back. Disable when `!buyable` with "Not on sale yet". Buy → `POST /shop/whatsapp/recharge {pack}` → `{paymentId, razorpayOrderId, keyId, amount, description, credits}` → open Razorpay Checkout in **order mode** (see §3: `lib/razorpay.ts` only does subscriptions today) → `POST /shop/whatsapp/recharge/verify {razorpayOrderId, razorpayPaymentId, razorpaySignature}`.
  - Success: "{credits} credits added". Refetch the card and history.
  - Errors: `WHATSAPP_PACK_UNAVAILABLE` (409) → "This pack isn't on sale any more."; `PAYMENTS_UNAVAILABLE` (503) → "Online payment isn't switched on yet."; `PAYMENT_INVALID` → existing copy plus "If money left your account, the credits arrive within a few minutes." (the webhook settles it).
  - The invoice is in Plan & billing → Payments (`purpose: 'whatsapp_recharge'`), shown by the existing `GET /shop/billing/payments/:id/invoice`. Label that purpose "WhatsApp credits" in the billing payments list.
- **History:** `GET /shop/whatsapp/history?cursor=` (30 per page, `nextCursor`). Rows: kind (recharge, "Order alert #10234", refund "Not delivered, credit returned", adjustment "By Adsapp: {note}"), `credits` (+/−), source badge (package or bought), date.

### 2.6 Events (P0)

Backend rule 16, PRD U-30–U-33. Logged-in user or owner, not staff.

**Navigation:** add an **Events** tab next to Home/Shops (side nav and bottom bar). This replaces the "hidden until the events API exists" comment in `components/shell/nav-items.ts:25`.

**`/events`** — feed
- `GET /browse/events?lat&lng&radiusKm&q&sort=popular|distance|newest&page` → `{items: EventCard[], page, hasMore}`. Uses the same location and radius as Home. Infinite scroll.
- The card copies the offer card: 1–3 photo swipe (`images`), title, "Sat 20 Dec, 6 PM – 9 PM", `placeName`, distance, `postedBy.name` or the tagged shop, a like heart with `likeCount` (2.8), Share (share sheet only, no count), and Report.
- Empty: "No events near you. Post one?" with a "Post an event" button.
- Search box (`q`, min 2).

**`/events/[id]`** — public, server-rendered with OG tags. `GET /browse/events/:id` (OptionalAuth for `liked`). `NOT_FOUND` → "This event has ended or isn't available."

**`/events/new`** and edit **`/events/mine/[id]`**
- First `GET /events/pricing` → `{available, price, priceWithGst, maxDays}`. When `!available`: "Posting events opens soon." Still allow saving a draft? The server allows drafts, so allow it with "You'll pay when posting opens."
- **Form:**
  - title 3–80
  - description 1–1000
  - start and end date-time (ISO with offset); hint "Must end within {maxDays} days"
  - place via `<PlacePicker>` → `location {lat,lng}` + `placeName` 2–120
  - 1–3 photos: `POST /events/uploads {contentType,size}` → PUT → `POST /events/uploads/confirm {key}`, same as offer photos
  - owners only: a "Show on my shop page" switch → `tagMyShop`
- Save → `POST /events` (draft) or `PUT /events/:id`. Then **Pay {priceWithGst}** → `POST /events/:id/checkout` → order-mode Razorpay → `POST /events/:id/checkout/verify` → "Your event is live."
- **Errors:**
  - `EVENT_IMAGE_REQUIRED` → photo field
  - `EVENT_DATES_INVALID` → date fields, server message
  - `OUTSIDE_SERVICE_AREA` → "This place is outside India."
  - `MEDIA_INVALID` → existing copy
  - `EVENT_POSTING_BLOCKED` (403) → "You can't post events. Contact support."
  - `EVENT_LOCKED {fields}` → "Once paid, the date, time and place can't change." (lock those fields when `paid` is true, but still handle the error)
  - `EVENT_STATE_INVALID` → server message and refetch
  - `PAYMENTS_UNAVAILABLE` → "Online payment isn't switched on yet."
  - `PAYMENT_INVALID` → existing copy
  - `RATE_LIMITED` → standard (10 drafts a day)

**`/events/mine`** (Profile menu "My events"; notification target)
- `GET /events/mine` → `{events: MyEvent[]}` (no paging). Status from `state`: Draft (not paid) with a Pay button, Live, Paused by Adsapp + `statusReason`, Ended, Removed + `statusReason`.
- Row actions: Edit, Delete (`DELETE /events/:id`; confirm "No refund"), Invoice when `payment.invoiceNumber` → `GET /events/payments/:paymentId/invoice` (fetch with auth and open it, same as the shop invoice).

**Shop page:** show `shop.events` (tagged live events) as an "Events here" row. These are already in `GET /browse/shops/:slug`.

### 2.7 Videos (P0) and shop videos (P0)

Backend rule 14. Adsapp never hosts video: YouTube links only, played in a `youtube-nocookie.com/embed/<id>` iframe **loaded only on tap**.

**`/videos`** — tab in the nav
- `GET /browse/videos?lat&lng&radiusKm&sort?&page` → `{items: VideoCard[], page, hasMore, sort}`. **Don't send `sort` by default**: the server picks Popular or Nearest. Show the sort control with the server's `sort` value selected.
- Card: `thumbnailUrl`, title, `channelName`, `caption`, `placeName`, distance. When `creator`, show a "Creator" badge with name and @handle linking `/creators/:id`. When `paidPartnership`, show "Paid partnership · {shop.name}". The shop tag links `/s/:slug`. `byShop` shows a "From the shop" label.
- Tap → a full-screen player sheet with the iframe.
- Report → ReportSheet `targetType:'video'`.

**`/videos/[id]`** — `GET /browse/videos/:id` (public, OG image = thumbnail).

**Post a video** (`/videos/new`; entry from `/videos` and `/videos/mine`)
- First `GET /videos/mine` → `{items, canPost, reason}`. When `!canPost`:
  - `reason:'creator_required'` → "Only approved creators post videos." with a link to `/profile/creator` (once 2.10 exists)
  - `reason:'blocked'` → "You can't post videos. Contact support."
- **Step 1:** paste a link → `POST /videos/preview {url}` → show thumbnail, title and channel. `VIDEO_LINK_INVALID` → "Paste a YouTube Shorts link"; `VIDEO_UNAVAILABLE` → "This video is private, deleted or can't be embedded."
- **Step 2:** place (`<PlacePicker>` → `location`, `placeName` 2–80); optional shop tag via a shop search (`GET /browse/shops?q=`) → `shopId`; caption ≤200; "Paid partnership" tick → `POST /videos`.
- **Errors:**
  - `CREATOR_REQUIRED`, `VIDEO_POSTING_BLOCKED` → as above
  - `PLAN_LIMIT_REACHED {resource:'shop_video'}` (an owner tagging their own shop) → "Your package allows {limit} shop videos."
  - `VIDEO_ALREADY_POSTED` → "This video is already on Adsapp."
  - `VIDEO_NOT_FROM_CHANNEL` → "Post videos from your own channel ({handle})."
  - `OUTSIDE_SERVICE_AREA` → "outside India"
  - `RATE_LIMITED` (20/hour)

**`/videos/mine`** (notification target): list with a status badge (live, hidden = "Hidden by Adsapp: {statusReason}", removed, unavailable = "YouTube no longer plays it"). Edit (`PUT /videos/:id`: everything but the link). Delete (`DELETE /videos/:id`).

**Shop videos** (`/shop/videos`, owner only, `MANAGE_PROFILE`; nav "Videos")
- `GET /shop/videos` → `{items: MyVideo[], used, limit}`. Header "Live videos {used} of {limit}". `limit === 0` → "Your package has no shop videos." with a billing link.
- Add → `POST /shop/videos {url, caption?}` (preview first with `POST /videos/preview`). It is placed at the shop pin with no place picker.
- Row: caption edit, Hide/Show (`PATCH /shop/videos/:id {hidden}`; showing takes a slot → `PLAN_LIMIT_REACHED`), Delete (`DELETE /shop/videos/:id`).

**Shop page:** a "Videos" row from `GET /browse/shops/:slug/videos` → `{items}`.

### 2.8 Likes (P0)

Already in progress for offers. Finish it and extend it to events.
- `PUT /offers/:id/like` and `DELETE …` (and `/events/:id/like`) → `{liked, likeCount}`. Update the card optimistically, then **replace it with the server's numbers**. Double-tap on the photo likes (U-29).
- Guests: `liked` is null. A tap → `requireLogin()` then like.
- Errors: `FORBIDDEN` → "You can't like your own shop's offers." / "…your own event." (roll back); `NOT_FOUND` → "This post isn't live any more."; `RATE_LIMITED` → silent rollback.
- Never cache `liked` across users. Feed pages for logged-in users are `no-store`; keep the query key per session (already done for the shop page).

### 2.9 Area banners — owner (P0) and admin review (P0)

**`/shop/banners`** (owner, `MANAGE_PROFILE`; nav "Banners")
- `GET /shop/banners` → `{banners: OwnerBanner[], usage{used, limit}}`. `limit === 0` → "Area banners come with Premium packages." with a billing link. Hide "Add".
- Card: image (8:3), linked offer or "Opens your shop page", dates, and a state badge from `state`: pending_review "Waiting for review", active "Showing", scheduled "Starts {date}", paused "Paused by Adsapp", rejected "Not approved: {statusReason}", removed, ended.
- **Add/Edit form:**
  - image upload `POST /shop/uploads {kind:'area_banner', contentType, size}` → PUT → `POST /shop/uploads/confirm {key}` (ask for 1600×600; the server crops to 8:3)
  - optional offer picker from the owner's offers that aren't ended or removed
  - start and end dates (≤30 days; must end by the offer's `validTo`)
  - → `POST /shop/banners` or `PUT /shop/banners/:id`. Note: "Every new or changed banner is checked by Adsapp before it shows to people within about 10 km of your shop."
- Edit shows only for states pending_review, active, rejected (`BANNER_EDITABLE_STATUSES`). Still handle `BANNER_STATE_INVALID`.
- **End now** → `POST /shop/banners/:id/end`.
- **Errors:** `PLAN_LIMIT_REACHED {resource:'banner', limit}` → "Your package allows {limit} banners at a time."; `SHOP_SUSPENDED`; `MEDIA_INVALID`; `VALIDATION_FAILED` on `offerId`/`endsAt` → field; `BANNER_STATE_INVALID` → refetch.

**Admin `/banners`** (nav Operations → "Banners", badge = pending count from the default query)
- `GET /admin/banners?status=pending_review|active|paused|rejected|removed&shopId&cursor&limit` → `{items: AdminBanner[], nextCursor}`. Default is pending, oldest first.
- Row: the image large, shop (link `/shops/:id`), `shop.packageName`, a "Not Premium now" warning when `!shop.premium`, the linked offer, dates, `reviewedBy`.
- Actions by status (`BANNER_ACTIONS`): approve (no reason), reject, pause, restore (no reason), remove → `POST /admin/banners/:id/action {action, reason?}` (reason 3–300 except approve and restore). Reuse `components/reason-dialog.tsx`.
- **Roles:** all admin roles view. Hide actions for `support` (they get FORBIDDEN).
- `BANNER_STATE_INVALID {status}` → "Someone already changed this banner." Refetch.

### 2.10 Paged owner lists (P0, broken today)

- **`/shop/items`:** `GET /shop/items?page=` → `{items, page, hasMore, total, limit, itemsEnabled}`. Use `useInfiniteQuery` with "Load more". Header "{total} of {limit} items". Disable Add when `total >= limit` with "You've reached {limit} items. Delete some to add more."
  - Map `ITEMS_LIMIT_REACHED {limit, count}` → "Your shop can have up to {limit} items." This applies to add and CSV import.
  - `ITEMS_NEED_ORDERS {reason: addon|delivery_off}`: see §3.
- **`/shop/offers`:** `GET /shop/offers?page=` → `{offers, page, hasMore}` (`ownerOfferListSchema`). FE currently uses its own `{offers}` schema (`queries/shop.ts:171`). Switch it to the shared schema and page it.

### 2.11 Report sheet for every target (P0)

`features/report/report-sheet.tsx`: build the reason list from shared `REPORT_REASONS[group]`, where group = `event` | `video` | `reel_request` | `shop` (offer, coupon and item use `shop`). Labels exist in admin `moderation-view.tsx:13-28`; move them to a shared web map. Use the title "Report this event/video/request". `ALREADY_REPORTED` for events and videos means one per user ever: "You already reported this."

### 2.12 Web push (P0 for shops)

- Add the Firebase JS SDK (FCM is in the agreed stack, CLAUDE.md "Push") and a `firebase-messaging-sw.js` service worker. New env: `NEXT_PUBLIC_FIREBASE_*` + `NEXT_PUBLIC_FCM_VAPID_KEY`.
- **When to ask:** never on first load.
  - Shop owners: on the dashboard home, as a card "Get new orders and bookings as alerts on this phone".
  - Customers: after their first order, coupon claim, booking or follow, a soft prompt first, then the browser prompt.
- Granted → `getToken` → `POST /notifications/push-tokens {token, device:"Chrome on Android"}`. On logout, or when the user turns it off → `POST /notifications/push-tokens/remove {token}`. Staff logins too (they get `new_order` / `new_appointment`).
- A push click opens `link` (the server sends a full URL). While a page is open, a push message invalidates the bell count, `/shop/orders` and `/shop/appointments`.
- Denied: show "Alerts are blocked in your browser settings" in Profile/Settings. Never ask again automatically.

### 2.13 Error copy additions (P0)

Add to `packages/api/src/messages.ts`. Codes with no entry today (checked against `packages/shared/src/errors.ts`):

| Code | Text |
|---|---|
| `ITEMS_LIMIT_REACHED` | "Your shop can have up to {limit} items." |
| `ORDER_TOO_LARGE` | "This order is too large. Split it into smaller orders." |
| `CHECKOUT_IN_PROGRESS` | "A payment is already open for your shop. Finish or close it first." |
| `CHECKOUT_ALREADY_PAID` | "This is already paid." |
| `CAPTCHA_REQUIRED` | (handled by the widget; fallback: "Please confirm you're human.") |
| `APPOINTMENTS_UNAVAILABLE`, `SESSION_FULL`, `SESSION_UNAVAILABLE`, `APPOINTMENT_LIMIT`, `APPOINTMENT_STATE_INVALID`, `OWN_SHOP_APPOINTMENT` | see 2.3/2.4 |
| `EVENT_*` (5 codes), `VIDEO_*` (5), `CREATOR_*` (5), `CHANNEL_ALREADY_CREATOR`, `CODE_*` (4), `REEL_REQUEST_LIMIT`, `BANNER_STATE_INVALID`, `WHATSAPP_NUMBER_NOT_VERIFIED`, `WHATSAPP_PACK_UNAVAILABLE`, `WHATSAPP_PACK_EXISTS`, `SUBSCRIPTION_CHANGED`, `OFFER_IMAGE_REQUIRED`, `PASSWORD_CHANGE_REQUIRED` | see each section; `OFFER_IMAGE_REQUIRED` → "Add at least one photo." `SUBSCRIPTION_CHANGED` → "The subscription changed, so this request was closed." |

Add `banner` and `shop_video` resources and use the **`package`** detail in `PLAN_LIMIT_REACHED` (see §3).

### 2.14 Admin event moderation (P0)

**`/moderation/events?event=`** (tab "Events" in the Reports page; deep link highlights one event)
- `GET /admin/moderation/events?view=open|handled&limit` → `{events: EventModerationGroup[]}`. Most reports first.
- Group: event photos, title, place, dates, `state`, `statusReason`, likes, poster (name, `canPostEvents`), the reason badges, and each report (reporter, note, photo).
- Actions → `POST /admin/moderation/events/:eventId/resolve {action: dismiss|pause|restore|remove, note (3–500, shown to the poster), reportIds?, blockPoster?}`. The "Also stop this person posting events" checkbox shows only with pause or remove. Confirm "No refund".
- **Roles:**
  - support: pause and remove only; the result is `status:'requested'` → toast "Sent to the super admin for approval". Dismiss and restore are FORBIDDEN, so hide them.
  - manager and above: all actions.
- `EVENT_STATE_INVALID` → server message, refetch.

### 2.15 Admin video moderation (P0)

**`/moderation/videos?video=`** (tab "Videos")
- `GET /admin/moderation/videos?view=open|all&status&cursor&limit` → `{items: AdminVideo[], nextCursor}`. Detail via `GET /admin/moderation/videos/:id` (reports list).
- Show the thumbnail with an embedded player on tap, channel, poster (`canPostVideos`), place on a small map, shop tag, `openReports`, `reporters`, and the `reasons` map.
- Actions (manager and above) → `POST /admin/moderation/videos/:id/action {action: dismiss|hide|restore|remove|block_poster|unblock_poster, reason 3–300}`.
- Correct the place or tag → `PUT /admin/moderation/videos/:id {location, placeName, shopId|null, reason}`.
- Support: view only.

### 2.16 Admin WhatsApp packs (P0) and shop card (P1)

**Packs:** a section in `/plans` ("WhatsApp credit packs"), visible to super_admin and admin, editable by super_admin only.
- `GET /admin/whatsapp/packs` → `{packs: AdminWhatsappPack[]}`.
- Inline edit name, credits, price (₹ → paise, excl. GST, 0 = not on sale), on sale, order → `PATCH /admin/whatsapp/packs/:code` (partial).
- "New pack" → `POST /admin/whatsapp/packs {code (a-z0-9_), name, credits, price, isActive, sortOrder}`. `WHATSAPP_PACK_EXISTS` → on the `code` field.
- Note: "Changing a pack never changes credits bought earlier."

**Shop detail card** (`/shops/[id]`): `GET /admin/shops/:id/whatsapp` → `{enabled, alertNumber (masked for support), verifiedAt, credits, history}`. Super admin: "Adjust credits" → `POST /admin/shops/:id/whatsapp/adjust {credits ±1..100000, ≠0, reason}`.

### 2.17 Reel-request reports in the shop queue (P1)

In `moderation-view.tsx`, reports with `targetType:'reel_request'` must not feed `remove_content`. Give them a separate "Remove request" button (manager and above) → `POST /admin/moderation/reel-requests/:id/remove {reason}` (204). Then refetch the queue.

### 2.18 Creator programme (P1; all three switches are off by default)

Build after the P0 list. Every screen must cope with the switch being off: the server answers `enabled:false`, FORBIDDEN, or NOT_FOUND "…not open yet", and the frontend shows "Coming soon" instead of an error.

**Stage 1 — creators** (customer accounts only, `role === 'user'`; hide for owners)
- **`/profile/creator`:** `GET /me/creator` → `{enabled, state, minSubscribers, application, reapplyAt}`.
  - `none` or `rejected` past `reapplyAt` → the **application form**:
    - channel link (`youtube.com/@handle`)
    - subscriber count (hint "at least {minSubscribers}")
    - 1–3 YouTube Studio screenshots: `POST /me/creator/uploads {contentType,size}` → PUT → send the key directly. These are private and have **no confirm step**.
    - home PIN code
    - 1–3 categories (`GET /categories`)
    - bio 10–300
    - a consent tick that must be true
    - → `POST /me/creator/application`
  - `pending` → "Waiting for review" with Withdraw (`DELETE /me/creator/application`).
  - `rejected` → reason + "Apply again from {reapplyAt}".
  - `approved` → link to `/creator`.
  - `revoked`/`blocked` → server text.
  - Errors: `CREATOR_APPLICATION_EXISTS`, `CREATOR_REAPPLY_WAIT {reapplyAt}`, `CHANNEL_ALREADY_CREATOR`, `CREATOR_BLOCKED`, `CREATOR_MIN_SUBSCRIBERS`, `VALIDATION_FAILED` on `homePincode`, `MEDIA_INVALID`.
- **`/creator`** (dashboard): `GET /creator/dashboard?days=7|30|90` → profile, `code {code, link, active}` (null while codes are off), `points`, `rank {position, of, district}` (null without a home), `signups {today, last30Days, total, waiting}`, `series[]` (bar chart), `liveReels`. Code card has "Copy link" and "Share". Tabs: Overview, My reels (= `/videos/mine`), Reel requests (stage 3). Edit profile → `PUT /creator/profile {homePincode, categoryIds, bio}`.
- **`/creators/[id]`** (public): `GET /creators/:id` + `GET /creators/:id/videos`.

**Stage 2 — codes and coins**
- **`/c/[code]`** (public landing): `GET /c/:code` → `{valid, code, creatorName, coins}`. Valid → "Join Adsapp with {creatorName}'s code and get {coins} coins" plus Sign up. Store the code in sessionStorage and open the login sheet. Invalid → "This code isn't active." with a normal sign-up.
- **After login:** `GET /me/creator-code` → `{canEnterCreatorCode, enterBy, creatorBonusPending}`.
  - If a stored code exists and `canEnterCreatorCode` → `POST /me/creator-code {code}` → `{status: credited|waiting_for_phone, coins, creatorName}`.
  - Also offer a "Have a creator code?" box in Profile until `enterBy`.
  - `waiting_for_phone` / `creatorBonusPending` → banner "Add your phone number to get your {coins} coins" with a link to the profile phone verification.
  - Errors: `CODE_INVALID`, `CODE_ALREADY_USED`, `CODE_WINDOW_CLOSED`, `CODE_ENTRY_LOCKED` (10 wrong an hour), FORBIDDEN (not a customer, or codes off).
- **`/profile/coins`:** `GET /me/coins?cursor` → `{balance, valuePaise, coinValuePaise, creatorBonusPending, history[], nextCursor}`. Show "{balance} coins · worth ₹{valuePaise/100}" and the note "Coins can't be bought, sold or cashed out. Ways to use them are coming." Spending is CR-10 and must not be built.

**Stage 3 — reel requests**
- **Shop `/shop/reel-requests`** (owner):
  - `GET /shop/reel-requests` → `{items, openCount, maxOpen}`.
  - Form: title 3–80, details 10–1000, creator offer ≤200 (free text), 0–3 photos (`/shop/reel-requests/uploads` + `/confirm`), ≤3 categories, end date → `POST` / `PUT /shop/reel-requests/:id`.
  - Close → `POST …/:id/close`; Delete → `DELETE …/:id`. Show `views` and `contactTaps`.
  - Errors: `REEL_REQUEST_LIMIT {limit}`; NOT_FOUND "not open yet" → "Coming soon"; `VALIDATION_FAILED` on `endsAt`.
  - Note: "Adsapp isn't part of the deal."
- **Creator `/creator/reel-requests`:** `GET /creator/reel-requests?lat&lng&radiusKm&categoryId&page` → page of requests with the shop's `whatsapp`/`phone`. Opening one → `POST …/:id/view`. Call or WhatsApp tap → `POST …/:id/contact {via}` (fire and forget). Report → ReportSheet `reel_request`.

**Admin**
- **`/creators/applications`** (manager and above):
  - `GET /admin/creators/applications?status&cursor` (oldest first) → detail `GET …/:id` (screenshots are 5-minute signed links, so refetch when an image fails to load; `proposedNamePart`).
  - Approve → `POST …/:id/approve {namePart?}` (an editable "Code name" field, 3–8 letters A–Z).
  - Reject → `POST …/:id/reject {reason}`.
- **`/creators`:** `GET /admin/creators?status&district&q&cursor` → table with code, points, sign-ups 7/30, live reels. Detail `GET /admin/creators/:id`.
  - `POST /admin/creators/:id/{revoke|block|restore} {reason}`.
  - `POST /admin/creators/:id/code/{off|on|replace} {reason}`.
- **`/creators/codes/[codeId]/signups`:** `GET /admin/creator-codes/:id/signups?status&cursor&limit` → rows (time, account, signed up with, IP, status, coins). Void the selected rows or a period → `POST …/signups/void {ids | from+to, reason}` → "Voided {voided}, took back {coinsTakenBack} coins."
- **Overview tile:** `GET /admin/coins` → "{coins} coins held by {holders} users (₹{valuePaise})".

### 2.19 Admin bell (P1)

Managers are told when a shop, event or video gets its 3rd reporter, and about code spikes. Those are notifications with admin links (`/moderation?shop=`, `/moderation/events?event=`, `/moderation/videos?video=`, `/creators/codes/:id/signups`). The admin app has no bell. Add one to `admin-shell.tsx` that reuses `GET /notifications`, `/notifications/unread-count`, `POST /notifications/read`.

---

## 3. Existing screens that are now wrong against the API

| Where | What is wrong | Fix |
|---|---|---|
| `addsapp_FE/apps/web/src/queries/shop.ts:204` (`/shop/items`) | Reads page 1 only; the API pages 50 at a time (items.controller.ts:50-62) and returns `total`, `limit` | 2.10 |
| `addsapp_FE/apps/web/src/queries/shop.ts:171` (`/shop/offers`) | Own `{offers}` schema, page 1 only; the API returns `ownerOfferListSchema {offers, page, hasMore}` | 2.10 |
| `addsapp_FE/apps/web/src/features/report/report-sheet.tsx:14-22` | Shop reasons only, so reports on events, videos and reel requests fail `reasonFits` with VALIDATION_FAILED | 2.11 |
| `addsapp_FE/packages/api/src/messages.ts` `OUTSIDE_SERVICE_AREA` | "Move the pin inside a service area": service areas no longer exist (rule 22); the code now means outside India | "This place is outside India. Move the pin." |
| `messages.ts` `DELIVERY_ADDON_REQUIRED`, `ITEMS_NEED_ORDERS` | Say "Delivery add-on"; add-ons were removed (OE-1). `reason:'plan'` no longer exists | "Delivery settings open with a package that includes Delivery." / reason `addon` → "Store items need a package with Delivery." |
| `messages.ts` `ADDON_NEEDS_PLAN` | Code no longer thrown | Delete the entry |
| `messages.ts` `PLAN_LIMIT_REACHED` | Builds "Your {plan} plan allows…" from `plan` (level code, e.g. "starter"). The error also carries `package` | Use the package name: "Your package allows {limit} {resource}." |
| `messages.ts` `PAYMENTS_UNAVAILABLE` | "Contact support to upgrade" is wrong for events and WhatsApp packs | "Online payment isn't switched on yet." |
| `addsapp_FE/apps/web/src/lib/razorpay.ts` | Subscription Checkout only (`razorpay_subscription_id`). Events and WhatsApp packs are one-time Orders (rule 11) | Add `openOrderCheckout({keyId, razorpayOrderId, amount, description})` returning `{razorpayOrderId, razorpayPaymentId, razorpaySignature}` |
| `addsapp_FE/apps/web/src/features/auth/login-flow.tsx` and the owner sign-up | No `CAPTCHA_REQUIRED` handling | 2.1 |
| `addsapp_FE/apps/web/src/features/location/location-sheet.tsx:70-75` | Search disabled without a Maps key, though `/browse/places?q=` needs none | 2.2 |
| `addsapp_FE/apps/web/src/features/shop-setup/wizard-steps.tsx:135-172` | GPS-only pin; no map, no accuracy | 2.2 |
| `addsapp_FE/apps/web/src/features/shop-page/shop-view.tsx` | Ignores `takesAppointments` and `events` from `publicShopSchema`; no videos row | 2.3, 2.6, 2.7 |
| `addsapp_FE/apps/web/src/components/shell/nav-items.ts:23-26` | Comment says appointments are a non-goal and events are hidden; both are now built | Add Events, Videos, Appointments |
| `addsapp_FE/apps/web/src/features/shop-dashboard/shop-shell.tsx:36-48` | No Appointments, Banners, Videos, WhatsApp alerts (or Reel requests) items | 2.4, 2.9, 2.7, 2.5 |
| `addsapp_FE/apps/web/src/features/shop-settings/billing-view.tsx` payments list | `purpose: 'whatsapp_recharge'` (and `banner`) need labels | "WhatsApp credits" |
| `addsapp_FE/apps/admin/src/features/moderation/moderation-view.tsx:71,156,166` | Treats `reel_request` like offer/coupon/item for `remove_content`, so VALIDATION_FAILED | 2.17 |
| `addsapp_FE/apps/admin/src/app/(panel)/approvals/page.tsx` | `SUBSCRIPTION_CHANGED` shown as a raw error; the queue isn't refreshed | Toast + invalidate the approvals query |
| `addsapp_FE/apps/admin/src/components/admin-shell.tsx:45-80` | No Banners, Events, Videos, Creators, WhatsApp packs entries | §2 |
| `addsapp_FE/docs/PRD.md` §5.3 | Still lists `/places` with cities/areas | Remove it when you next touch the doc; the admin app must never get city/area screens |

---

## 4. Do not build, and open questions

**Do not build**
- AI Poster Studio / AI Offer Creative Studio: no editor, no token wallet (Stage 2).
- Share counts anywhere. Share only opens the share sheet, WhatsApp or Copy link.
- Service areas, cities or "outside your area" gates, and any admin city/area screen.
- SMS / MSG91 options. Phone codes say "on WhatsApp".
- Phone or email on staff logins.
- The creator channel verification code step (CR-02 dropped).
- Creator posting caps (removed); coin spending, cash-out or transfer (CR-10 undecided).
- Instagram Reels links (U-28, P1), online order payment, reviews, native apps.
- Basic/Premium "+ Delivery only" packages (not offered; show only what `/plans` returns).
- Any frontend-only limit (2 tokens/day, 3 upcoming, 20 videos/hour, 4 sessions/day, 30-day banners…). Show the server's refusal instead.

**Open questions for the product owner**
1. **Place search coverage.** `GET /browse/places?q=` finds only pincodes that already have live shops. At launch most Kerala pincodes have none, so a user can't type their own PIN. Should the search also return directory pincodes with a known centre (backend change), or do we rely on Google Places? Either way, **is the Google Maps key ready?** The shop wizard has no map without it.
2. **Owner shop flags.** `GET /shop` has no `appointmentsActive` (and no reel-requests switch), so the dashboard must call `/shop/appointments/settings` just to decide whether to show the menu item. Add `appointmentsActive` to `ownerShopSchema` and a public `reelRequestsEnabled` (backend change)? Until then we show the item to everyone with the permission and an upsell page.
3. **WhatsApp alert status on orders.** `whatsappAlertStatusSchema` exists in shared (`whatsapp.ts:182`) but no order response carries it. Should the shop order page show "WhatsApp sent / delivered / failed"?
4. **Event and pack prices are ₹0.** Events and WhatsApp packs can't be sold until the super admin sets prices. Should we launch the Events tab with feed + "Posting opens soon", or hide it until a price exists?
5. **Push opt-in.** Confirm: ask shops right away on the dashboard, and ask customers only after a first order, claim, booking or follow.
6. **Malayalam.** Is the Kerala launch English-only, or must the customer app ship in Malayalam? This decides whether we add i18n now (LAUNCH-TODO §3).
7. **Creator programme timing.** It is PRD Phase 2/P1 and switched off. Confirm it can follow the Kerala launch.
8. **Admin overview counts.** Pending banners, open event/video reports and pending creator applications are not in `/admin/overview`. Add them for nav badges (backend change), or poll each queue?
