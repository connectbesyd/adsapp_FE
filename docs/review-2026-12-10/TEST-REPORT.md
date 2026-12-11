# Test report — 10 Dec 2026

Tester, phase 1. Everything below was run against the real local stack: API :4001 with the worker, web :3100, admin :3101, Postgres, Valkey, SeaweedFS and Mailpit. Nothing was mocked. No app source was changed. The frontend code changed while these tests ran, so every result has a time (IST).

- Scripts, logs and 240+ screenshots: `/tmp/claude-1000/s/057626884316/scratchpad/tester/`. Screenshots are in `shots/`, named `<role>-<width>-<route>.png` and `flow-*.png`.
- Two new reproduction tests are in `apps/web/e2e/tester-findings.spec.ts` (T-4 and T-8). Both fail now, as they should until the bugs are fixed.
- The machine rebooted at about 19:41. I restarted the API (`pnpm --filter api dev`), the worker (`dev:worker`) and the frontends (`pnpm dev`) at 20:11.

## 1. Command results

| Time (IST) | Command | Result |
| --- | --- | --- |
| 16:40 | `pnpm typecheck` | Pass (4/4 tasks) |
| 16:40 | `pnpm lint` | Pass: 0 errors, 7 warnings (`no-img-element` in `photo-frame.tsx`; React Compiler "incompatible library" in `otp-steps.tsx`, `offer-form.tsx`, `locations-view.tsx`, `report-sheet.tsx`) |
| 16:41 | `pnpm test` | Pass: api 7/7, web 23/23, admin has no tests |
| 16:41 | `pnpm e2e` (system Chromium) | 5 passed, 2 failed: `admin.spec` wrong-password text (T-6) and `coupon.spec` (T-5) |
| 20:12 | `pnpm typecheck` | Pass |
| 20:12 | `pnpm lint` | Pass: 0 errors, 7 warnings |
| 20:12 | `pnpm test` | **Fail**: `packages/api/src/client.test.ts` › "falls back to the server's message for codes without copy". `BAD_REQUEST` now has its own copy, so the test got "That request wasn't understood…" instead of "Bad thing". Fixed by 20:52 |
| 20:48 | `pnpm e2e` (9 tests, 2 of them mine) | 4 passed, 5 failed: `admin.spec` (T-6), `coupon.spec` (T-5), `customer.spec` follow toggle (**T-1, new**), and my two reproductions (T-4, T-8) |
| 20:51 | `pnpm typecheck` | Pass |
| 20:52 | `pnpm lint` | Pass: 0 errors, **8** warnings (new: `shop-banners/banners-view.tsx:170`, `shop-setup/wizard-steps.tsx:136`, `shop-settings/delivery-view.tsx:49`) |
| 20:52 | `pnpm test` | Pass: api 7/7, web 23/23 |
| — | `pnpm build` | Not run by me: the dev servers were using `.next`. The lead ran a production build of both apps on a copy, and it passed |

## 2. Bugs: P0 flows

Severity: **blocker** = a P0 flow can't be completed; **major** = a flow breaks or the wrong thing happens for real users; **minor** = cosmetic, misleading or an edge case. I found no blockers.

### T-1 · major · A logged-in user's first tap opens the login sheet
- **Screen:** shop page `/s/[slug]` (Follow). The same `requireLogin` path is used for like, claim, order and report. Files: `apps/web/src/queries/actions.ts` and the session/`requireLogin` provider in `apps/web/src/app/providers.tsx`.
- **Steps:** Log in as a customer (9000000003). Open `/s/ravis-fancy-store-ht0l` and tap **Follow** straight away, before the boot-time `/auth/refresh` has finished.
- **Expected:** The follow is sent (`POST /shops/:id/follow`). At worst the tap waits for the session.
- **Actual:** The "Log in to Adsapp — Log in to follow shops…" sheet opens and no follow request is sent. If you wait about 3 s, it works. This is why `e2e/customer.spec.ts` now fails: `expect(follow).not.toHaveText("Follow")`, received "Follow". The trace shows only `/me/following` and `/auth/refresh`, with no follow POST. On a slow phone network this window is long.
- **Evidence:** `shots/follow-fast-click-login-sheet.png`, `follow2.mjs`. Probable fix: while the session is still `loading`, treat it as unknown (wait or disable), not as a guest.

### T-2 · major · The cart doesn't pick the default address, so the first "Place order" fails
- **Screen:** `/cart`. Files: `apps/web/src/features/cart/cart-view.tsx:63` and `apps/web/src/app/(customer)/cart/page.tsx:44`.
- **Steps:** The customer has one saved location, which is the default. Add an item from a delivering shop, open `/cart` and tap **Place order**.
- **Expected:** The default address is already selected and the order is sent.
- **Actual:** No radio is selected (`radio checked before click: false`) and the form shows "Choose where to deliver". `defaultValues.addressId` is worked out on the first render, when `useLocations()` hasn't loaded yet (`addresses=[]`), and react-hook-form never updates it. Fix: `reset`/`setValue` when the locations arrive, or render the form only after they load.

### T-3 · major · Admin Revenue "Group by Area" sends a value the API refuses
- **Screen:** admin `/revenue`. File: `apps/admin/src/features/money/money-views.tsx:184`.
- **Expected:** The options match the API. `revenueQuerySchema.groupBy` is `day | month | plan | district | state` (areas were removed on 7 Dec in favour of places by pincode).
- **Actual:** The option `<option value="area">` sends `groupBy=area`, which gets `400 VALIDATION_FAILED`. District and State aren't offered. I found this in the code and the shared schema. I didn't click it, because admin logins were rate-limited.

### T-4 · minor · The offer form keeps "Add at least one photo" after a photo is added
- **Screen:** `/shop/offers/new`. File: `apps/web/src/features/offers/offer-form.tsx` (`errors.root.server` is never cleared when `photos` changes).
- **Steps:** Fill in the title, percent and end date. Tap **Save and publish**: the server answers 422 `OFFER_IMAGE_REQUIRED` and the banner shows, which is correct. Then add a photo.
- **Actual:** The upload works (1.3 s) but the red "Add at least one photo of the offer." banner stays until the next submit.
- **Evidence:** `shots/flow-offer-uploaded-360.png`. Repro test: `e2e/tester-findings.spec.ts` › T-4.

### T-5 · major (test suite) · `e2e/coupon.spec.ts` is out of date and fails every run
- **File:** `apps/web/e2e/coupon.spec.ts`.
- **Actual:** The test publishes an offer without a photo. The API answers `422 {"code":"OFFER_IMAGE_REQUIRED"}`, and the test waits 60 s for `/shop/offers` and times out. The P0 offer → claim → redeem flow itself works; I ran it by hand with a photo (§4).
- **Fix:** Upload a photo in the test, as `tester-findings.spec.ts` does with `setInputFiles`, and end the offer afterwards.

### T-6 · minor (test suite) · `e2e/admin.spec.ts` expects the wrong text
- The admin login correctly shows "Wrong email or password." (`INVALID_CREDENTIALS`), but the test looks for `/Wrong login ID or password|Too many wrong passwords/`. Update the regex.

### T-7 · minor · Shop orders: a new order is counted and listed under "In progress" too
- **Screen:** `/shop/orders`. Files: `apps/web/src/app/shop/(dashboard)/orders/page.tsx:14` and `features/shop-orders/shop-orders-views.tsx:67`.
- **Actual:** With a single new order (#2), the tabs read **New 1 · In progress 1**, and the order is in both lists. The API's `status=active` and `counts.active` include `placed`. The UI labels them "In progress" but doesn't take away the new ones.
- **Evidence:** `shots/orders-board-1440.png`.

### T-8 · minor · Not-found pages answer HTTP 200 (soft 404)
- **Routes:** `/s/<unknown-slug>`, `/s/<slug>/offers/<unknown-id>`, `/events/<unknown-id>`, `/videos/<unknown-id>` and `/appointments/<unknown-id>`. Each shows a good "not here" screen but returns 200. Unknown app routes return 404 with the new branded page, which is correct.
- **Why it matters:** Shared links and search engines see these as real pages. `notFound()` from the server component would fix it.
- **Repro test:** `e2e/tester-findings.spec.ts` › T-8.

### T-9 · minor · Owners can open the staff-only Change password page
- **Screen:** `/shop/account/password`. It posts to `POST /auth/staff/password`, which is for staff. Owners log in with an OTP and have no password, but the page opens for them (`shots/owner-1440-_shop_account_password.png`). Hide it or redirect when the role isn't `staff`.

### T-10 · minor · A public page can show an old coupon count and "Get coupon" for an ended offer
- **Screen:** `/s/[slug]` at 360 px (`shots/guest-360-_s_ravis-fancy-store-ht0l.png`, 20:17).
- **Actual:** About 3–4 minutes after a coupon was claimed and the offer was ended (20:13–20:15), a guest still saw the offer with "5 coupons left" and **Get coupon**. The server refuses the claim. The PRD allows 60 s of ISR. I saw this on the dev server only, so check it on a production build.

### T-11 · minor · Redemption list shows "by —" for owner redemptions
- **Screen:** `/shop/redeem`, "Last 20 redemptions". Every row reads "Customer · 15% off … · by —". When the owner redeems, show "by you" or the owner's name.

### Fixed during the review (re-check only)
| What | Seen | Fixed by |
| --- | --- | --- |
| Owner offers and items lists fetched only the first page of 50 (`GET /shop/offers`, `/shop/items` had no `page`) | 16:45, `queries/shop.ts:171/204` | 20:22: `useInfiniteQuery` with `page`. Items checked with 52 items: 50 shown, **Load more** shows 52 and the button goes away. Offers past 50 not checked (the shop has 23) |
| `/shop/billing` crashed: "ownerOfferListSchema is not defined" (500 plus the Next error screen) | 20:15, while the file was being edited | 20:16 crawl: loads |
| Shop hero at 360 px: the name wrapped into the stats; "Open now" overlapped "Followers" | 20:17, `shots/guest-360-_s_ravis…png` | 20:45: no overlap (checked with bounding boxes) |
| Unbranded Next 404 page | 16:47 | 20:45: branded "This page isn't here" (HTTP 404) |
| `packages/api` unit test (BAD_REQUEST copy) | 20:12 | 20:52 |

## 3. Bugs: new screens (tested 20:30–20:50)

### N-1 · minor · Shop appointments: a bad `?date=` shows "Check your connection"
- **Screen:** `/shop/appointments?date=not-a-date`. File: `apps/web/src/app/shop/(dashboard)/appointments/page.tsx`.
- **Actual:** The API answers 400 `VALIDATION_FAILED` ("Use YYYY-MM-DD"), and the page shows "Something went wrong. Check your connection and try again." That message is wrong for a 400. Ignore a bad date and use today instead.

### N-2 · minor · The video form shows raw zod text
- **Screen:** `/videos/new`. File: `apps/web/src/features/videos/video-form.tsx`.
- **Actual:** Submitting without a place shows "Choose where the video was made" (good) and also "Too small: expected string to have >=2 characters", the raw zod default for the place-name field. Give that field a friendly message or hide it while no place is chosen.

### N-3 · minor · Admin `/plans` overflows at 360 px
- `scrollWidth 405 > 360`. The admin panel isn't a phone target (PRD §3), so this is cosmetic.

### Checked and working on the new screens
- **`/events`:** empty state. **`/events/new`:** with `GET /events/pricing` `available:false` it says "Posting events opens soon. You can save a draft now and pay once it opens", and the only button is **Save draft**. That's the right message while payments are off. **`/events/mine`:** shows a draft with "Posting events opens soon".
- **`/videos`, `/videos/mine`:** empty states. **`/videos/new`:** a bad link shows "Paste a YouTube Shorts link". **`/videos/<unknown>`:** "This video isn't on Adsapp any more" (but see T-8).
- **`/shop/videos`:** a bad link shows "Paste a YouTube Shorts, watch or youtu.be link". A fake Shorts id gets the server's `VIDEO_UNAVAILABLE` message on the form. The page shows "0 of 3" from the package.
- **`/shop/whatsapp`:** 100 credits from the package; packs show "Not on sale yet", with their **Buy** buttons disabled (price 0).
- **`/shop/banners`:** "Area banners come with Premium packages" (the Basic package has 0 slots).
- **Appointments end to end:** I enabled bookings and set a daily 09:00–23:00 session of 10 min through the API. The customer on `/s/ravis-fancy-store-ht0l/book` tapped **Book**, entered a name and phone, tapped **Get my token**, and got "Token #72 booked, come between 8:30–9:15 PM, waiting for approval". The owner's `/shop/appointments` showed it, and **Approve** worked. The customer's `/appointments` showed "Confirmed" and the detail page's **Cancel booking** showed "Booking cancelled". A guest sees "isn't taking bookings" when bookings are off.
  - For the backend: the owner's view says "83 left" while the customer's says "12 tokens left" for the same session. The window "8:30–9:15 PM" for a booking made at 8:50 PM starts before the booking time.
- **Location sheet:** searching "682030" lists "Kakkanad, Ernakulam 682030 · Kerala · 1 shop". The dev pilot-area button works. Place chips aren't shown, because the `/browse/places` near list is empty (fewer than 10 live shops).
- **Report sheet:** shop reasons are listed (Fake shop … Something else) with a photo option. I couldn't check event and video reasons: no events or videos exist.
- **UX fixes:** the home feed shows a skeleton while loading (12 skeleton blocks with the feed delayed 3 s). The shop hero at 360 px is fixed. The owner's `/profile` has a link to `/shop`. The shop **More** sheet opens and **Esc** closes it. The 404 page is branded.
- **Phone search:** `/search?q=9000000001` finds nothing. If "phone search" means finding a shop by its phone number, it doesn't work.
- **Admin:** `/plans` shows the WhatsApp credit packs (`wa_100/500/2000`, "Not buyable" at ₹0) and all package and settings fields, including `maxItemsPerShop`. `/banners` queue, `/moderation/events` and `/moderation/videos` load with empty states at 1440 and 360 px, with no console errors.
- **Not checked:** the captcha (Turnstile shows only when the server asks for it, and I couldn't make it ask); map pin and place search inside the shop wizard (the test shop is already published); a Razorpay one-time payment (payments are off locally); offers past 50.

## 4. Exploratory P0 walk-through (Node Playwright, real API)

| Flow | Width | Result |
| --- | --- | --- |
| Guest crawl: 21 routes (home, shops, search, shop, offer, business, privacy, terms, wallet, orders, profile, cart, notifications, help, events, videos, unknown shop and offer, signup, login, 404) | 360 and 1440 | No console errors, overlays or stuck loaders. Guest-only pages show "Log in to see…". Soft 404s: T-8 |
| Customer crawl: 19 routes, including the new ones | 360 and 1440 | Clean (the only 404s happened while I had paused the shop on purpose) |
| Owner crawl: 21 dashboard routes | 360 and 1440 | Clean at 20:16–20:24 (the billing crash at 20:15 was a file mid-edit) |
| Admin crawl: 20 panel routes | 1440 and 360 | Clean; `/plans` overflows at 360 px (N-3) |
| Owner offer: no photo → server 422 → "Add at least one photo of the offer." | 360 | Pass (but see T-4) |
| Owner offer: photo upload → Save and publish with a coupon (5) → the list shows "Live · Coupon on 0/5" | 360 | Pass (with the worker running; see note below) |
| Customer: Get coupon on the shop page → "Coupon 2WCJNU4H is in your wallet" → offer page shows "In your wallet" → wallet shows the code | 1440 | Pass |
| Owner redeem: bad code → `NOT_YOUR_COUPON` "This code isn't a coupon from your shop." with **Try another code**; the right code in lowercase → preview → Confirm → Redeemed; again → "Already used … Used 10 Dec at 8:14 PM" | 360 | Pass |
| Wallet after redeem: the Used tab lists it | 360 | Pass |
| Owner claiming their own shop's coupon | 360 | No **Get coupon** button is shown to the owner, so I couldn't trigger `OWN_SHOP_COUPON` |
| Signup with an already-registered phone → `ALREADY_REGISTERED` → "This already has a shop on Adsapp. **Log in instead**" | 360 | Pass |
| Staff login, wrong password → "Wrong login ID or password." | 360 | Pass |
| Customer login, wrong code (e2e) → "Wrong code… tries left" | 1440 | Pass |
| Admin: guest → `/login?next=%2Fshops`; wrong password → "Wrong email or password."; wrong code → "Wrong code. 4 tries left." | 1440 | Pass |
| Admin: overview → shops → shop detail → Pause (an empty reason is refused: "Write a reason (at least 3 characters).") → Paused → Restore → Live | 1440 | Pass |
| Admin: Subscriptions → Give a plan → search "Ravi" → Basic + Appointments + Delivery, 30 days → "Granted" | 1440 | Pass |
| Owner delivery settings: 99 km → "From 0.5 to 30 km" (shared rule); save → "Delivery settings saved" | 1440 | Pass |
| Owner add item: offer price above price → "The offer price must be lower than the price"; save → "Item saved" | 1440 | Pass |
| Customer order: Add → cart (₹150 + ₹20) → Place order: first refused in the UI (T-2); then the server's `NOT_DELIVERING_NOW` showed "This shop isn't delivering right now. Try during its delivery hours." (the shop's own delivery hours were 10:00–20:00) | 360 | Error UI correct |
| Order #2: placed → owner board → Accept → Preparing → Out for delivery → Delivered; the customer's detail page shows the full timeline | 360 / 1440 | Pass (counts: T-7) |
| Order #3: placed → customer cancels with a reason → "This order was cancelled 'QA test cancel'" | 360 | Pass |
| Billing page (Basic, payments off): "Online payment isn't set up yet…", meters 1/10, 1/3, 1/1; all packages show "Price coming soon" | 360 | Pass |
| Staff page: 1 of 1 staff; **Add staff** at the limit | 360 | The page loads. I didn't get to the limit refusal (script selector) |

**Note on photo uploads (16:50, before the reboot):** `POST /shop/catalog/uploads/confirm` answered `503 MEDIA_NOT_READY`. The preview never appeared within 30 s, and the next publish got `OFFER_IMAGE_REQUIRED` with no visible message (alerts were empty). After 20:11, with the worker running, the same upload took 1.3 s. Please check that `MEDIA_NOT_READY` shows on the photo field ("We couldn't prepare this photo…") and doesn't leave the field stuck. I couldn't reproduce it again without stopping the worker.

## 5. API calls: frontend vs backend

I extracted every `api.get/post/put/patch/delete('/…')` in `apps/web/src`, `apps/admin/src` and `packages/api/src` (225 calls at 20:52) and matched them against every `@Get/@Post/…` in `addsapp_BE/apps/api/src/modules/**/*.controller.ts` (257 routes).

### Mismatches
| FE call | File | Backend | Problem |
| --- | --- | --- | --- |
| `GET /admin/revenue?groupBy=area` | `apps/admin/src/features/money/money-views.tsx:184` | `groupBy: day\|month\|plan\|district\|state` | `area` is refused (400); district and state are missing (T-3) |
| `POST /shop/offers` without a photo | `apps/web/e2e/coupon.spec.ts` | `images` 1–3 required (`OFFER_IMAGE_REQUIRED`) | The test is out of date (T-5). The app sends `images: string[]` correctly, not `poster` |
| `GET /shop/offers`, `GET /shop/items` with no `page` | `apps/web/src/queries/shop.ts` | Paged, 50 per page | Fixed during the review (now `page` plus `hasMore`) |

The calls built from variables all resolve to real routes:
- `/${kind}/${id}/like` → `/offers|events/:id/like`
- `/admin/shops/${id}/${move}` → pause, suspend, restore
- `/admin/users/${id}/${a}` → block, unblock, delete
- `/shop/${step}` → basics, location, photos, contact
- `/shop/offers/${id}/${action}` → publish, pause, end
- `/admin/approvals/${id}/${approve?…}` → approve, reject

Payload checks:
- Billing subscribe sends `{ package }`, and admin grant uses `{ package }`: one package per shop, as required.
- Offer bodies send `images`. OTP uses `channel: 'whatsapp' | 'email'`.
- Order bodies send `expectedTotal`, and `PRICE_CHANGED`, `ITEM_UNAVAILABLE` and `PHONE_REQUIRED` are handled.

### Backend routes no screen calls yet (20:52)
| Area | Routes |
| --- | --- |
| Admin creators and coins | `GET /admin/creators`, `/admin/creators/:id`, `POST /admin/creators/:id/:action`, `/admin/creators/:id/code/:action`, `GET/POST /admin/creators/applications[/:id/approve\|reject]`, `GET /admin/coins`, `GET/POST /admin/creator-codes/:id/signups[/void]` |
| Admin, other | `POST /admin/categories` (can't add a category), `PATCH /admin/shops/:id` (edit a shop), `PATCH /admin/accounts/:id` (change an admin's role), `GET/POST /admin/shops/:id/whatsapp[/adjust]` (credit adjust), `GET /admin/banners/:id`, `PUT /admin/moderation/videos/:id`, `POST /admin/moderation/reel-requests/:id/remove`, `GET /admin/settings` (data comes from `/admin/plans`, which is fine) |
| Web | `GET /shop/status` (PRD §5.2 lists it for the dashboard home), `GET /shop/insights/offers/:id` (per-offer detail), `POST /notifications/push-tokens[/remove]` (push not wired), `GET /auth/me` |
| Not for the frontend | `POST /webhooks/razorpay`, `GET/POST /webhooks/whatsapp` |

## 6. Test data I changed (local DB)

- **Admin logins.** At 16:42 I reset the password of `admin@adsapp.local` with `pnpm admin:create`, which was allowed at the time. Someone else then replaced that account as super admin at 17:21. The admin flows used `superadmin@adsapp.local`, which the lead provided. I did not reset or replace any admin after the lead said not to.
- **Ravi Fancy Store.**
  - Paused and restored once (logged with reasons).
  - Given **Basic + Appointments + Delivery for 30 days** through the admin grant. After testing I switched delivery off and set bookings to disabled; delivery hours are left at 00:05–23:55.
  - Added 3 "QA-TEST item …" items and 42 "QA-TEST bulk N" items (to test paging past 50).
  - Added the offer "QA-TEST e2e mxho26hm" (now ended).
  - The weekly appointment schedule is set to 09:00–23:00 every day.
- **Orders and bookings.** Order #2 (delivered) and #3 (cancelled) for customer 9000000003; appointment token #72 (cancelled).
- **Coupons.** Coupon 2WCJNU4H was claimed and redeemed.
