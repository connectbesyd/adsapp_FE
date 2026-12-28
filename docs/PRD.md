# Adsapp Web Frontend — PRD v1.0

26 Nov 2026 · Frontend build spec

The product spec is the backend PRD (`addsapp_BE/docs/PRD.md`, v1.2). This document doesn't repeat it. It covers how the web frontends are built, every screen with its requirement IDs and API calls, the design system, and the order of work. API request and response shapes are the zod schemas in `addsapp_BE/packages/shared/src`. When this document and the backend PRD disagree, the backend PRD wins.

| Item | Detail |
| --- | --- |
| Apps | **Web** (`apps/web`, Next.js): the end-user PWA plus the shop dashboard under `/shop/*`. **Admin** (`apps/admin`, Next.js): the company's admin panel |
| Scope | P0 requirements only (backend PRD §6–8). Phase 2 is out: native apps, AI Studio, online order payment, reviews, Instagram Reels |
| Deadline | Web MVP live **10 December 2026** (moved from 3 December); feature freeze 5 December (to be confirmed) |
| API | NestJS REST API. Dev: `http://localhost:4001` (Swagger at `/docs`). Prod: `https://api.adsapp.in` |
| Hosts | Web `adsapp.in` (dev `:3100`), admin `admin.adsapp.in` (dev `:3101`). The API's CORS already allows both dev ports |
| Design reference | `prototype.svg` (home feed, laptop) and `prototype_pg_shop.png` (shop page) in this folder |

## 1. Principles

### 1.1 The server decides. Frontend checks are only there to give fast feedback

Every rule is enforced by the API (backend CLAUDE.md: "enforce on the server, never trust the client"). The frontend never stands in for it.

1. **Forms use the server's own schemas.** Each form validates with the zod schema the API uses (`@adsapp/shared`, e.g. `shopLocationSchema`, `offerInputSchema`), so users see a mistake before they submit. Passing the client check never skips the request: the server checks everything again.
2. **Server errors show on the field.** `VALIDATION_FAILED` returns `details.issues: [{ path, message }]`. The form puts each message on the field at that path (`setError`), and shows the issues that match no field at the top of the form. Domain errors (`PLAN_LIMIT_REACHED`, `OFFER_LOCKED`, `OUTSIDE_SERVICE_AREA`, …) get their own UI (§6).
3. **The UI never checks permissions, limits or states on its own.** The screen is driven by flags the server returns: `nextStatuses` (order buttons), `itemsEnabled`, `usage` and `limit` (plan meters), `locked` (offer terms), `canCancel`, `missing` (publish checklist), `assignableRoles`, `paymentsEnabled`. The UI may hide a button the server says isn't allowed, but it still handles the server refusing it.
4. **No fake auth, OTP or payments.** OTP codes are checked only by the API. In development use the test phones (`9000000001`–`9000000003`, code `123456`) and Mailpit (`http://localhost:8025`) for email codes. A Razorpay payment counts only after `POST /shop/billing/verify` succeeds.
5. **The server does the money.** Amounts are integer paise. The cart shows a local estimate. The total the customer agrees to is the server's: send `expectedTotal`, and on `PRICE_CHANGED` show the server's new totals.
6. **Route guards are only for UX.** Middleware and layout guards send people to the right screen; the API's `AuthGuard`, `@Roles` and `@ShopAccess` are what protect the data.
7. **Contract checks in development.** In development every API response is parsed with its `@adsapp/shared` response schema, and mismatches are logged, so we notice when the API's shapes and the UI's drift apart. Production skips this parse.
8. **End-to-end tests run against the real API**, not mocks (§8).

### 1.2 Product rules the UI must respect

- **Browsing never needs login (U-10).** The actions that do (follow, like, claim, order, report, post) call `requireLogin()`, which opens the login sheet and brings the user back to the same screen with the action still pending.
- **Location stays on the device.** It is kept in `localStorage` (U-02) and sent only as `lat/lng` on each browse request. Radius is one of 1, 3, 5, 10, 20, 30, 50 km; the default is 5.
- **Mobile first.** Every screen works at 360 px, tap targets are at least 44 px, and every screen has loading, empty and error states. Text contrast is at least 4.5:1, everything works from the keyboard on a laptop, and the layout holds at 200% zoom.
- **Time** is shown in Asia/Kolkata. **Money** is formatted with `formatRupees(paise)`.

## 2. Architecture

### 2.1 Repository layout

```
addsapp_FE/
  apps/
    web/        Next.js App Router: end-user PWA (/) + shop dashboard (/shop/*)   :3100
    admin/      Next.js App Router: admin panel                                    :3101
  packages/
    ui/         design tokens (Tailwind v4 theme) + components shared by both apps
    api/        fetch client, ApiError, session + refresh, error-code → message map
  docs/PRD.md   this file
```

pnpm workspaces + Turborepo, the same tooling as the backend. **`@adsapp/shared` is a copy of the backend's package** (`packages/shared`, built to `dist`), so the frontend validates with the schemas the API uses and the repo builds on its own (Vercel builds only this repo). The backend's copy is the real one: change it there and run `pnpm sync:shared`; `pnpm sync:shared --check` reports a stale copy.

### 2.2 Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript strict |
| Styling | Tailwind CSS v4 with the tokens in §4. Components are our own (`packages/ui`), built on native elements. No component kit |
| Server data | TanStack Query v5 (cache, infinite scroll, invalidation after mutations) |
| Forms | react-hook-form + `@hookform/resolvers/zod` with the `@adsapp/shared` schemas |
| Icons | lucide-react |
| Charts | Recharts (S-14 insights, A-08 revenue) |
| QR | `qrcode.react` (wallet), `@zxing/browser` (Redeem space camera scanner) |
| Location | Browser GPS, place search (our own API) and saved locations. No maps library or key (Google Maps removed, 26 Dec 2026); Directions are plain links to google.com/maps |
| Toasts | sonner |
| Tests | Vitest + Testing Library (units), Playwright (e2e against the local API) |

### 2.3 How data flows

- **API client (`packages/api`).** `api.get/post/put/patch/delete(path, { body, query, schema })` sends `credentials: 'include'` and the bearer token, and turns any error into an `ApiError { status, code, message, details }`. On `TOKEN_EXPIRED` it refreshes once and retries. If several requests expire at the same moment, they wait on one shared refresh. On `SESSION_EXPIRED` it clears the session.
- **Sessions.** The access token is held in memory only, never in localStorage. The refresh token is the API's httpOnly cookie. On boot the app calls the refresh endpoint for the remembered session kind. The kind (`user` or `staff`) is the only thing saved in localStorage, and it isn't secret.

  | Kind | Login | Refresh / logout | Cookie (path) |
  | --- | --- | --- | --- |
  | End user and shop owner | `/auth/otp/*`, `/auth/google`, owner sign-up | `/auth/refresh`, `/auth/logout` | `adsapp_rt` (`/auth`) |
  | Shop staff | `/auth/staff/login` | `/auth/staff/refresh`, `/auth/staff/logout` | `adsapp_staff_rt` (`/auth/staff`) |
  | Admin | `/auth/admin/login` → `/login/verify` | `/auth/admin/refresh`, `/auth/admin/logout` | `adsapp_admin_rt` (`/auth/admin`) |

- **Server-rendered public pages.** The shop page and offer page (`/s/[slug]`, `/s/[slug]/offers/[id]`) are server components with `generateMetadata` (title and image preview for shared links, U-19), revalidated every 60 s to match the API's feed cache. Logged-in extras (following, already claimed) load on the client afterwards.
- **Uploads.** `POST …/uploads` returns `{ key, uploadUrl, headers }`. The browser `PUT`s the file straight to storage, then saves `key` in the form. Files never pass through our servers. Type and size are checked first against `IMAGE_CONTENT_TYPES` and `SHOP_LIMITS.MAX_UPLOAD_BYTES` (10 MB), and the server checks them again.
- **Insights events.** `POST /track` is sent from the browser only (never from server rendering) on shop page open (`visit`), offer open (`offer_view`), Get coupon (`coupon_click`) and item tap (`item_click`). Guests send a random `deviceId` kept in localStorage.
- **PWA.** Web manifest, icons, an install prompt, and a service worker for push (FCM, once the Firebase config exists).

## 3. Layouts and navigation

From the prototype:

| Width | End-user layout | Shop dashboard | Admin |
| --- | --- | --- | --- |
| Phone (< 768 px) | Top bar: location pill and bell. Bottom nav: Home, Shops, Wallet, Orders, Profile | Top bar with shop name and status. Bottom nav: Home, Orders, Redeem, Offers, More | Not a target (laptop tool); stays usable down to tablet |
| Tablet (768–1279 px) | Header with search. Left rail as icons | Left rail as icons | Collapsible sidebar |
| Laptop (≥ 1280 px) | Prototype layout: header (logo, location pill, search, likes, bell, avatar). Left column: "List your business" card and nav. Centre: feed. Right column, on the feed (Home) only: "Find what you love" (nearby shops with follow buttons) and "Events near you". The shop page has its own right column about that shop. Book a token and Home delivery suggest up to 6 Premium shops that take tokens or deliver (at least 10 km around, nearest first; no column when there are none). Other pages have none | Left sidebar with labels, content up to 1100 px | Fixed sidebar, data tables |

Nav items from the prototype that aren't in the PRD are left out: **Scratch cards** isn't a requirement, and **Book appointment** is a non-goal (PRD §2). **Events** and the right-column "Events near you" are designed in but hidden until the events API exists (§7).

## 4. Design system

Taken from the prototype. All of these are tokens in `packages/ui` (Tailwind `@theme`).

| Token | Value | Use |
| --- | --- | --- |
| `primary` | `#3862FD` | Main buttons, links, active nav, "List your business" card (white text 4.85:1) |
| `primary-soft` / `primary-ink` | `#E6ECFF` / `#2F55E4` | Active nav background and secondary buttons ("Discover more"); `primary-ink` is the text on them (5.0:1) |
| `accent` | `#FF5BD4` | Decoration only (icon tints, illustrations): white text on it is 2.7:1 |
| `accent-strong` | `#D61F9B` | Badges with numbers, Following button (white text 4.6:1) |
| `accent-soft` / `accent-ink` | `#FFE3F7` / `#A3127A` | Location pill background and its text |
| `canvas` | `#F1F1F1` | Page background |
| `surface` | `#FFFFFF` | Cards, header |
| `ink` | `#111111` | Body text |
| `muted` | `#6B6B6B` | Secondary text, timestamps. The prototype's `#7C7C7C` is 4.2:1, below the 4.5:1 rule |
| `line` | `#E6E6E6` | Borders, dividers |
| Status chips | success `#0B7A37` on `#E3F6EA`, warning `#B45309` on `#FEF3C7`, danger `#C62A2F` on `#FDE8E8` | All at least 4.5:1 |
| Radius | cards `10px`, inputs and buttons `12px`, pills and avatars full | |
| Type | Poppins. 14/16 body, 18 card titles, 22–28 page titles; 500 and 600 weights | |
| Spacing | 4 px grid. Cards have 18 px padding; columns have 32 px gaps on laptop | |

**Components:** Button (primary, soft, ghost, danger; sm, md, lg; loading), IconButton (round 44 px grey, like the heart and share buttons), Input, Textarea, Select, Checkbox, Switch, OTP input (6 boxes, paste aware), Field (label, hint, error), Card, Badge and StatusChip, Avatar (logo with initials fallback), Tabs, SegmentedControl (radius, ranges), Sheet (bottom on phone, dialog on laptop), Dialog, Toast, Skeleton, EmptyState, ErrorState (with retry), Pagination and InfiniteList, ImageUpload (pick, preview, upload progress, remove, reorder), Stat tile, Chart card, DataTable (admin), Timeline (orders), Countdown (going live), Money.

**Shared building blocks:** OfferCard (photo card in the shape the owner picked: Tall 4:5, Square 1:1 or Wide 16:9, carousel-ready for 1–3 photos), CouponCard, ShopCard, ShopRow (right rail), CategoryStrip (round icons as in the prototype), BannerCarousel, LocationPicker (GPS, place search, saved locations), RadiusPicker, LoginSheet, ReportSheet, ShareButton (`navigator.share`, falling back to WhatsApp and Copy link).

## 5. Screens

Each screen is built as a pure **view** (props in, UI out) plus a **page** that loads the data. In the design phase the page passes typed fixtures; connecting the API swaps them for query hooks (§8). Server errors each screen must handle are listed in the Notes column; their UI is in §6.

### 5.1 End user — `apps/web`

| Route | Screen | IDs | API | Notes |
| --- | --- | --- | --- | --- |
| `/` | Home: banners, category strip, feed (All / Offers / Coupons), filters (open now, sort), infinite scroll | U-01, U-03–U-05, U-07, U-10 | `GET /browse/banners`, `GET /categories`, `GET /browse/feed` | Needs a location: first visit shows the location prompt. Radius outside the list → 400 (shouldn't happen from the UI). Distance is worked out on the device from `shop.location` |
| `/shops` | Shops list with filters | U-06 | `GET /browse/shops` | Premium is ordered by the server |
| `/search?q=` | Search results: offers and shops | U-07 | `GET /browse/feed?q=`, `GET /browse/shops?q=` | `q` is 2–60 characters (schema) |
| `/s/[slug]` | Shop page (SSR): banner, logo, follow, open now, timings, Directions link, call/WhatsApp, share, offers, coupons, items (offer items first, filter and sort), report | U-08, U-09, U-12, U-19, U-20a | `GET /browse/shops/:slug`, `POST/DELETE /shops/:id/follow`, `POST /track` | `NOT_FOUND` → "This shop isn't on Adsapp right now". `delivery` block only when delivering. Add to cart only when `delivery` is not null |
| `/s/[slug]/offers/[id]` | Offer page (SSR, shared link): poster, discount, terms, validity, items, Get coupon, shop card | U-05, U-14, U-19 | `GET /browse/offers/:id`, `POST /coupons/:couponId/claim` | Claim errors: `ALREADY_CLAIMED` (open wallet), `COUPON_SOLD_OUT`, `COUPON_UNAVAILABLE`, `OWN_SHOP_COUPON` |
| sheet | Location picker: GPS, place search, saved locations; radius | U-02, U-03 | `GET /me/locations` (logged in) | GPS denied → place search |
| sheet | Login: phone OTP, email OTP, Continue with Google, consent | U-11, U-20 | `POST /auth/otp/send`, `/auth/otp/verify`, `/auth/google` | `resendIn` countdown; `OTP_INVALID {attemptsLeft}`; `OTP_EXPIRED`; `OTP_TOO_MANY_ATTEMPTS`; `OTP_LOCKED {retryAfter}` (suggest the other channel); `SMS_UNAVAILABLE` (switch to email); `ADMIN_LOGIN_REQUIRED`; `ACCOUNT_BLOCKED`; Google hidden when `GOOGLE_UNAVAILABLE` |
| `/wallet` | Coupon wallet: Active, Redeemed, Expired; code + QR, shop distance and timings | U-15 | `GET /me/coupons?status=` | QR = `qrToken`, code shown in large type for reading aloud |
| `/cart` | Cart (one shop), quantities, address, note, the verified phone the shop calls, totals, place order (cash on delivery) | U-16 | `GET /me/locations`, `POST /orders` | Cart is kept on the device. Errors: `ORDERS_UNAVAILABLE`, `NOT_DELIVERING_NOW`, `OUTSIDE_DELIVERY_AREA {distanceM, radiusM}`, `BELOW_MIN_ORDER`, `ITEM_UNAVAILABLE {itemIds}`, `PRICE_CHANGED {…}`, `ADDRESS_INCOMPLETE {missing}`, `PHONE_NOT_VERIFIED` (verify-phone sheet, then retry once), `OWN_SHOP_ORDER`, `RATE_LIMITED` |
| `/orders`, `/orders/[id]` | Orders (Active / Past) and detail with status timeline, cancel while placed | U-17 | `GET /me/orders`, `GET /me/orders/:id`, `POST /me/orders/:id/cancel` | Cancel shown only when `canCancel`; still handles `ORDER_STATE_INVALID` |
| `/notifications` | Bell list, mark read, open link | U-13 | `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read` | The link is a path in this app |
| `/profile` | Name, phone, email (change by OTP), offer notifications switch, logout | U-18 | `GET/PATCH /me/profile`, `POST /me/contact/otp`, `/me/contact/verify` | `PHONE_IN_USE`, `EMAIL_IN_USE` |
| `/profile/locations` | Saved locations (map pin + address), default | U-18, U-02 | `GET/POST /me/locations`, `PUT/DELETE /me/locations/:id` | `LOCATION_LIMIT_REACHED` (10) |
| `/profile/following` | Followed shops, mute, unfollow | U-12 | `GET /me/following`, `PATCH/DELETE /shops/:id/follow` | Paused shops listed but not openable (`isLive`) |
| `/profile/delete` | Delete account with an OTP to your own phone or email | U-20 | `POST /me/delete/otp`, `POST /me/delete` | `ACCOUNT_DELETE_BLOCKED` (owner with a shop), `CONTACT_MISSING` |
| `/help`, `/help/tickets/[id]` | Raise and follow support tickets | S-16 | `POST/GET /tickets`, `GET /tickets/:id`, `POST /tickets/:id/messages` | Users and owners share this |
| sheet | Report a shop or offer: reason, note, optional photo | U-20a | `POST /reports/uploads`, `POST /reports` | `ALREADY_REPORTED {retryAfter}`, `REPORTING_DISABLED` |
| `/privacy`, `/terms` | Static pages, grievance officer contact (IT Rules) | U-20 | none | Text from the company |

### 5.2 Shop owner and staff — `apps/web` under `/shop`

| Route | Screen | IDs | API | Notes |
| --- | --- | --- | --- | --- |
| `/business` | "List your business" landing: plans summary, start sign-up | S-01 | `GET /plans` | Linked from the left-column card |
| `/shop/signup` | Owner sign-up: phone → OTP → email → OTP → consent | S-01 | `POST /auth/owner/signup/phone`, `/phone/verify`, `/email`, `/email/verify` | `ALREADY_REGISTERED` → "Log in instead" (no code sent); `SIGNUP_EXPIRED` → back to the phone step; OTP errors as for login |
| `/shop/login` | Owner: phone or email OTP. Staff tab: login ID + password; first login sets a new password with consent | S-01, S-18 | `/auth/otp/*`, `POST /auth/staff/login` | `OTP_LOGIN_REQUIRED` (Google tried), `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED {retryAfter}`, `PASSWORD_CHANGE_REQUIRED` → new password step, `STAFF_DISABLED` |
| `/shop/setup/[step]` | Wizard: basics → location → photos (optional, skip) → timings and contact → preview and publish; progress bar, saved after every step | S-02 | `POST /shop`, `PUT /shop/basics`, `/location`, `/photos`, `/contact`, `POST /shop/uploads`, `POST /shop/publish`, `GET /categories` | `SHOP_ALREADY_EXISTS`, `CATEGORY_INVALID`, `OUTSIDE_SERVICE_AREA`, `MEDIA_INVALID {field}`, `SHOP_INCOMPLETE {missing}` (checklist from `statusCard.missing`), `SHOP_ALREADY_PUBLISHED`. The wizard resumes at `wizardStep + 1` |
| `/shop` | Dashboard home: status card (setting up, going live countdown, live, paused, suspended with reason), today's orders, redemptions, new followers, plan, quick links | S-03 | `GET /shop`, `GET /shop/status`, `GET /shop/orders?status=active`, `GET /shop/redeem/recent` | `SHOP_NOT_SET_UP` → wizard. Staff see only what they're allowed |
| `/shop/orders`, `/shop/orders/[id]` | Board (new with sound alert, in progress), history with filters (status, date), detail with timeline and next-step buttons, reject or cancel with reason | S-11, S-12 | `GET /shop/orders`, `GET /shop/orders/:id`, `POST /shop/orders/:id/status` | Buttons come from `nextStatuses`. `ORDER_STATE_INVALID {status, allowed}` → refresh the order. Poll every 15 s until push exists |
| `/shop/redeem` | Camera QR scanner + code entry → preview (offer, first name, validity) → one-tap confirm; last 20 | S-13 | `POST /shop/redeem/preview`, `POST /shop/redeem`, `GET /shop/redeem/recent` | `ALREADY_REDEEMED {redeemedAt}`, `NOT_YOUR_COUPON`, `COUPON_EXPIRED`. Code normalised with `normalizeCouponCode` |
| `/shop/offers` | Offers by state (draft, scheduled, live, paused, expired, ended, removed); publish, pause, end; coupon on or off; per-offer stats | S-05, S-08, S-09, S-15 | `GET /shop/offers`, `POST /shop/offers/:id/publish`, `/pause`, `/end`, `PUT/DELETE /shop/offers/:id/coupon`, `GET /shop/insights/offers` | `PLAN_LIMIT_REACHED {resource, limit, plan}` → upgrade prompt; `OFFER_STATE_INVALID` |
| `/shop/offers/new`, `/shop/offers/[id]` | Offer form: title, poster, discount type (percent, flat, buy X get Y, free item), terms, valid from–to, linked items (only when `itemsEnabled`), coupon (total limit, expiry) | S-08, S-09 | `POST /shop/offers`, `PUT /shop/offers/:id`, `POST /shop/catalog/uploads` | `OFFER_LOCKED {reason}` → locked fields read-only (`locked`); `CONTENT_REMOVED`; validation issues on fields |
| `/shop/items` | Items: list (offer items first), add and edit (photo, price, offer price, stock, hide), CSV bulk import (≤ 200 rows, all or nothing) | S-06, S-07 | `GET /shop/items`, `POST /shop/items`, `PUT /shop/items/:id`, `POST /shop/items/import`, `POST /shop/catalog/uploads` | `itemsEnabled = false` → read-only plus "Take orders with the Delivery add-on" card; `ITEMS_NEED_ORDERS {reason}`. CSV row errors come back as `items.N.field` paths and are shown per row |
| `/shop/insights` | Charts: followers, visitors, coupon clicks, item clicks, buyers, claims, redemptions, orders; 7, 30 or 90 days; totals and change | S-14, S-15 | `GET /shop/insights?range=`, `GET /shop/insights/offers/:id` | Free plan: null metrics → upgrade card. Owner only |
| `/shop/profile` | Shop details, photos, location, timings and contact (the wizard forms in edit mode) | S-02 | same as the wizard | `SHOP_SUSPENDED` → read-only |
| `/shop/delivery` | Delivery add-on status and settings: on/off, hours, time, radius, fee, minimum order, free above | §4, S-02 | `GET/PUT /shop/delivery` | `DELIVERY_ADDON_REQUIRED {availableOnPlan}` → "Buy the Delivery add-on" (or upgrade) |
| `/shop/billing` | Current plan, limits used, plans to choose, Delivery add-on, cancel, payments and GST invoices | S-04 | `GET /shop/billing`, `GET /plans`, `POST /shop/billing/subscribe`, `/delivery-addon`, `/verify`, `/cancel`, `/delivery-addon/cancel`, `GET /shop/billing/payments`, `GET …/payments/:id/invoice` | `paymentsEnabled = false` → "Contact support to upgrade". Razorpay Checkout → `/verify`; `PAYMENT_INVALID`, `ALREADY_SUBSCRIBED`, `PLAN_UNAVAILABLE`, `ADDON_NEEDS_PLAN`, `NO_SUBSCRIPTION`. Owner only |
| `/shop/staff` | Staff logins: add (name, optional username), temporary password shown once, reset password, remove; plan limit | S-18 | `GET/POST /shop/staff`, `POST /shop/staff/:id/reset-password`, `DELETE /shop/staff/:id` | `PLAN_LIMIT_REACHED`, `STAFF_USERNAME_TAKEN`. Owner only |
| `/shop/account/password` | Staff change their own password | S-18 | `POST /auth/staff/password` | `INVALID_CREDENTIALS` on the current password |
| `/shop/help` | Tickets (same screens as `/help`) | S-16 | `/tickets*` | Staff can't raise tickets (customer routes) |

What staff see is decided by `STAFF_PERMISSIONS` (items, offers and coupons, orders, redeem). Hiding the other nav items is for convenience only; the API answers `FORBIDDEN` if staff call those routes, and the UI shows a "not available for staff logins" state.

### 5.3 Admin — `apps/admin`

| Route | Screen | IDs | API | Notes |
| --- | --- | --- | --- | --- |
| `/login` | Email + password → email OTP | A-01 | `POST /auth/admin/login`, `/login/verify` | `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED {retryAfter}`, OTP errors. Idle logout after 1 hour (16 Dec 2026; was 30 min) is enforced by the server; the UI handles `SESSION_EXPIRED` |
| `/setup-password` | Set a password from the invite link (`#token=`) | A-02 | `POST /auth/admin/setup-password` | `SETUP_LINK_INVALID`; minimum length `ADMIN_PASSWORD_MIN_LENGTH` |
| `/` | Overview tiles, graphs per day | A-03 | `GET /admin/overview`, `GET /admin/overview/trends` | |
| `/shops/new` | New shops: waiting to go live first, then live in the last 7 days; photo, pin; pause, suspend or restore with a reason | A-04 | `GET /admin/shops/new`, `POST /admin/shops/:id/pause`, `/suspend`, `/restore` | Support can't act (the API refuses; the buttons are hidden by role) |
| `/shops`, `/shops/[id]` | Directory with filters (q, status, plan, area, category); detail: profile, offers, items, orders, stats; edit on request; close for good (managers and above) | A-05 | `GET /admin/shops`, `GET/PATCH /admin/shops/:id`, `GET/POST /admin/shops/:id/close` | `SHOP_CLOSE_BLOCKED`, `SHOP_CLOSED`; no actions on a closed shop |
| `/moderation` | Reports grouped by shop, most reported first; dismiss, warn, remove content, pause, suspend, restore | A-11 | `GET /admin/moderation?view=`, `POST /admin/moderation/shops/:shopId/resolve` | Support gets `status: requested` for remove content |
| `/users`, `/users/[id]` | Users (customers, owners, staff); orders, coupons, follows; block, unblock, delete on request, report option; new number for a lost phone (every role) | A-12 | `GET /admin/users`, `GET /admin/users/:id`, `POST …/block`, `/unblock`, `/delete`, `/report-option`, `/phone-change` | Support sees masked contacts (the server masks them). `PHONE_IN_USE`, `PHONE_CHANGE_UNAVAILABLE` |
| `/lookup` | Search by order number, coupon code, phone, email or id; bookings by phone | A-13 | `GET /admin/lookup?q=` | The search text never goes in the URL |
| `/subscriptions` | All / expiring in 7 days / payment failed; search; grant, extend, cancel | A-06 | `GET /admin/subscriptions`, `POST /admin/subscriptions/grant`, `/:id/extend`, `/:id/cancel` | `status: 'requested'` → "Sent to the super admin for approval" |
| `/payments` | Payments; search, status filter; refund | A-07 | `GET /admin/payments`, `POST /admin/payments/:id/refund` | `REFUND_INVALID` |
| `/revenue` | By day, month, plan or area; CSV export | A-08 | `GET /admin/revenue` (`format=csv`) | Not for support (the API refuses; the menu hides it) |
| `/payouts` | Creator payouts: who has money due, the transfers written down, one search box for both; the super admin writes one down or cancels a wrong entry | CR-16 | `GET /admin/creator-payouts/due`, `GET/POST /admin/creator-payouts`, `POST /admin/creator-payouts/:id/cancel` | Not for support. `PAYOUT_INVALID` |
| `/plans` | Packages: prices, limits and level names (super admin edits; others view) | A-09 | `GET /admin/plans`, `PATCH /admin/plans/:code`, `PATCH /admin/packages/:code` | |
| `/settings/[group]` | Platform settings, one page per group, listed under **Settings** in the menu: `billing`, `feed`, `events`, `queues`, `creators` (super admin edits; others view) | A-09 | `GET /admin/plans`, `PATCH /admin/settings` | `/settings` opens the first group |
| `/places` | Cities, areas (centre + radius on a map), categories | A-10 | `GET/POST/PUT /admin/cities`, `/admin/areas`, `/admin/categories` | |
| `/approvals`, `/approvals/[id]` | The requests a person made or can decide (`canDecide`): the super admin all, an admin refunds up to the limit and lost phones, a manager lost phones; each shows the shop, payment or package and what approving does; search within a tab | A-15 | `GET /admin/approvals`, `GET /admin/approvals/:id`, `POST /admin/approvals/:id/approve`, `/reject` | `APPROVAL_DECIDED` |
| `/tickets`, `/tickets/[id]` | Tickets: search, status, assignee (anyone on the team), replies, internal notes | A-14 | `GET/PATCH /admin/tickets/:id`, `GET /admin/tickets`, `GET /admin/tickets/assignees`, `POST /admin/tickets/:id/messages` | |
| `/accounts` | Admin accounts: invite (only roles in `assignableRoles`), edit, disable, enable, resend link | A-02 | `GET/POST /admin/accounts`, `PATCH /admin/accounts/:id`, `POST …/disable`, `/enable`, `/setup-link` | `ROLE_NOT_ALLOWED` |
| `/activity` | Activity log with filters, before and after values, cursor pages | A-16 | `GET /admin/activity-log` | |

## 6. Server errors → what the user sees

`packages/api` keeps one table from error code to message and action. Screens can override it where the table above says so.

| Code | Default UI |
| --- | --- |
| `VALIDATION_FAILED` | Messages on the matching fields (`details.issues[].path`); anything else in a banner at the top of the form |
| `TOKEN_EXPIRED` | Invisible: refresh and retry once |
| `SESSION_EXPIRED`, `UNAUTHORIZED` | Logged out; the login sheet (web) or login page (admin) opens, then returns to the same screen |
| `FORBIDDEN` | "You don't have access to this" state; for staff, "Ask the shop owner" |
| `NOT_FOUND` | Not-found page or "no longer available" state |
| `RATE_LIMITED`, `OTP_LOCKED`, `ACCOUNT_LOCKED` | Message with a countdown from `retryAfter`; the button is disabled until it ends |
| `PLAN_LIMIT_REACHED` | Upgrade sheet: "Your {plan} plan allows {limit} {resource}" → `/shop/billing` |
| `ITEMS_NEED_ORDERS`, `DELIVERY_ADDON_REQUIRED`, `ORDERS_UNAVAILABLE` | Explains what is missing using `reason`: buy the add-on, switch delivery on, or (plan) contact support |
| `PRICE_CHANGED` | The cart shows the server's new subtotal, fee and total, and asks to confirm again |
| `ALREADY_REGISTERED` | "This number/email already has a shop" with **Log in instead** |
| `INTERNAL`, network error | "Something went wrong" with **Try again**; the form keeps what was typed |

## 7. Waiting on the backend

PRD v1.2 (24 Nov) added features the API doesn't have yet. The frontend builds them when their endpoints land; until then they stay hidden. No buttons that do nothing.

| Feature | IDs | What the frontend needs from the API |
| --- | --- | --- |
| 1–3 photos per offer | S-08, U-05 | `images: Media[]` on offer inputs and responses (today: a single `poster`). The card is built as a carousel, so this is a data change |
| Likes | U-29 | `POST/DELETE` like endpoints for offers and events; `likeCount` and the user's `liked` on cards and pages |
| Share counting | U-19 | A share endpoint for offers (sharing itself works now through `navigator.share`) |
| Popular-first order | U-34 | `sort=popular` on `/browse/feed` (today: `distance`, `newest`) |
| Paid events | U-30–U-33, A-11b | Events feed, post and pay (Razorpay Orders), my events, report, moderation queue |
| Videos | U-24–U-27, S-20, A-11a | Videos feed, post a YouTube Shorts link, my videos, report, moderation queue |
| Banner creation | U-04 | Nothing creates banners yet; the carousel shows whatever `/browse/banners` returns |
| Typed client | — | Backend CLAUDE.md plans `packages/shared/src/api` generated from OpenAPI. Until then `packages/api` uses the shared zod types directly |

## 8. Build plan

Each phase runs in the order below, so the launch-critical paths are done first.

1. **PRD** (this document).
2. **Design.** Monorepo scaffold, tokens and components, app shells, then every screen as a view with typed fixtures (`fixtures/*.ts`, typed with the `@adsapp/shared` types so they can't drift from the API). Screens can be reviewed in the browser without the API.
3. **Connect the API.** Replace the fixtures with TanStack Query hooks and mutations; map server errors (§6); then run each flow against the local API.
4. **Test.** Vitest for the API client, error mapping and form wiring; Playwright for the P0 flows against the local API: browse → claim → wallet; owner sign-up → wizard → publish; offer + coupon → redeem; order → shop board → delivered; admin login → pause shop.

| Order | Screens |
| --- | --- |
| 1 | Shell, home feed, location and radius, shop page, offer page, login sheet, wallet |
| 2 | Owner sign-up, shop login, wizard, dashboard home, offers and coupon form, Redeem |
| 3 | Admin login, overview, new shops, shops, moderation |
| 4 | Cart, orders (customer and shop), items, delivery settings, billing, notifications, profile, following |
| 5 | Insights, staff, tickets, remaining admin screens (users, look-up, subscriptions, payments, revenue, plans, places, approvals, accounts, activity) |

**Done means:** typecheck, lint and tests pass; the screen works at 360 px and 1440 px; it has loading, empty and error states; every server error listed for it shows the right UI; and it was run against the local API.

## 9. Status — 26 November 2026

Steps 1–3 of §8 are done for every P0 screen in §5 that has an API. Both apps pass typecheck, lint and a production build. 23 unit tests and 7 Playwright tests run against the local API.

| Area | Screens | Connected to the API | Checked end to end against the local API |
| --- | --- | --- | --- |
| End user (§5.1) | 17 routes + login, location and report sheets | Yes | Browse, OTP login (a wrong code refused by the server), follow, wallet, profile, session kept after a reload |
| Shop owner and staff (§5.2) | Sign-up, login, 5-step wizard, 14 dashboard routes | Yes | Owner login; every dashboard screen loads; offer + coupon → customer claim → redeem → second redeem refused; plan limit (3 coupons) refused by the server; delivery and items locked by the server's flags |
| Admin (§5.3) | Login, set password, 18 panel routes | Yes | Guest redirect, wrong password and bad invite link refused by the server. Logged-in screens need an admin login to check (none was available) |

**Not checked yet:** owner sign-up with a new phone and the wizard's publish; staff login; Razorpay Checkout (payments are off until KYC); file uploads to Spaces; orders (the test shop has no Delivery add-on); every logged-in admin screen.

## 10. Open items

- **`@adsapp/shared` for CI and deploy:** done 22 Dec 2026: copied into `packages/shared`, refreshed with `pnpm sync:shared`.
- **Google client ID** for Continue with Google (also `GOOGLE_CLIENT_IDS` on the API). Until then the button is hidden.
- **Firebase web config and VAPID key** for push. Until then the bell polls the unread count.
- **Logo, brand name ("Adsapp" vs "AdsApp" in the prototype) and final colours** from the company.
- **Terms, privacy policy and grievance officer** text.
