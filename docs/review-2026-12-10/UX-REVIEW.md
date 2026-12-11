# Adsapp frontend — UI/UX review, 10 Dec 2026

For the frontend developer. Based on the running app (web :3100, admin :3101), logged in as owner 9000000001, at 360×800 and 1440×900, plus a slow-network run (400 ms, 50 KB/s), a keyboard tab-through and a Malayalam text test. Screenshots: `/tmp/claude-1000/s/057626884316/scratchpad/uiux/shots/` (`m-*` = phone, `d-*` = laptop, `x-*` = special tests). Another agent was editing `offer-card.tsx`, `photo-frame.tsx` and the events feature while this review ran, so check those items against the latest code.

Priority: **P0** = broken, or blocks a core task for many users. **P1** = clear UX/a11y defect, fix before launch. **P2** = polish.

---

## 1. Issues, ranked

### P0

| # | Screen | File | What's wrong | Fix |
|---|---|---|---|---|
| P0-1 | Home, first paint (all users) | `features/feed/home-view.tsx` (`if (!p.origin) return <LocationPrompt />`), `app/(customer)/page.tsx` (`origin={ready ? location : null}`) | Before hydration `ready` is false, so a **returning user with a saved location sees "What's on offer near you? → Choose location"** and the pill reads "…". On a slow network this lasts 10 s or more (`x-slow-4s.png`, `x-slow-10s.png`), and tapping the button does nothing until JS loads. | Pass `ready` to `HomeView`. When `!ready`, render a skeleton (category-strip skeleton + 2× `OfferCardSkeleton`). Show `LocationPrompt` only when `ready && !location`. In `LocationPill`, when `!ready` render `<Skeleton className="h-4 w-28" />` instead of "…". Do the same on `/shops` and `/search`. |
| P0-2 | Shop page `/s/[slug]`, 360 px | `features/shop-page/shop-hero.tsx` | The hero breaks: the 112 px avatar, the name column and the stats `<dl>` share one flex row, so the name gets ~100 px and wraps to 3–6 lines. "Followers" and "Open now" overlap the place name (`m-shop.png`, `x-malayalam-shop.png`). | Avatar `size="lg"` on phones (`size-20 -mt-10 sm:size-28 sm:-mt-16`). Name block: `basis-full sm:basis-auto sm:flex-1` (own row on phones). Stats `<dl>`: `w-full justify-start gap-8 sm:w-auto` on its own row. Put the category, place and badge on separate lines: `flex flex-wrap gap-x-2 gap-y-1`, with the badge in its own span (no orphan "·"). Name: `text-[22px] sm:text-[28px] line-clamp-2 break-words`. |
| P0-3 | Every customer screen on phones | `components/shell/mobile-bars.tsx` | **Phones have no way into search.** The top bar has only the location pill and the bell, and search isn't in the bottom nav. `SearchBox` only appears in the `md+` header. | Add a search `IconButton` (lucide `Search`) to the left of the bell in `MobileTopBar`, linking to `/search`. On `/search` with no `q`, autofocus `SearchBox`. Also put a tappable fake search field (h-12, routes to `/search`) at the top of Home on phones, above `CategoryStrip`. |
| P0-4 | Phone: business sign-up and dashboard entry | `components/shell/side-nav.tsx` (`BusinessCard`, `md+` only), `features/profile/profile-view.tsx` | On phones there is no link to `/business` or `/shop`. Shop owners, the paying customers, can't find "List your business". On laptops the card shows **"Open my shop dashboard" to guests and to customers who aren't owners**. | Profile: add a first `LinkRow`. For owners: "My shop dashboard" (`Store` icon) → `/shop`. For everyone else: "List your business — free" → `/business`. In `RequireUser`'s guest state, add a secondary link "Own a shop? List it free". In `BusinessCard`, show the dashboard link only when `session.user?.role === 'owner'`; for guests show "Already listed? Log in" → `/shop/login`. |
| P0-5 | All forms (web and admin) | `packages/ui/src/styles.css`, `field.tsx` (`control`), `Switch` | Input borders use `line` #E6E6E6 on white, a contrast of **1.25:1**. WCAG 1.4.11 needs 3:1 for a field's edge, and the fields look invisible on the admin login (`d-admin-login.png`). The Switch's off track (#CFCFCF) is 1.56:1. The search box on `/search` is `bg-canvas` on a `canvas` page, so it has no visible edge (`m-search.png`). | Add the token `--color-line-strong: #8a8a8a` (3.45:1). In `control`, change `border-line` → `border-line-strong`. Switch off: `bg-line-strong`. Checkbox: fine (native). `SearchBox`: `bg-surface border border-line-strong` when it is not inside the white header (prop `tone="onCanvas"`). Keep `line` for dividers and card edges only. |
| P0-6 | Touch targets < 44 px | `packages/ui/src/button.tsx` (Button `sm` = h-9, used 57×; IconButton `sm` = size-9), `navigation.tsx` (`Chip` h-9, `Segmented` h-9/h-8), `photo-frame.tsx` arrows size-9, `offers-view.tsx` Edit link h-9, `offer-tile.tsx` "In wallet" h-9, `shops-view.tsx` category Select h-9, `timings-editor.tsx` remove size-9, cart ± (IconButton sm) | Cart quantity ±, "Get coupon", filter chips, sort and range segments, and sheet close are all 32–36 px. Many first-time users will mis-tap these. | Fix once in `packages/ui` with Tailwind 4.3's `pointer-coarse:` variant: Button sm `h-9 pointer-coarse:h-11`, IconButton sm `size-9 pointer-coarse:size-11`, Chip `h-9 pointer-coarse:h-11`, Segmented md `h-9 pointer-coarse:h-11`, sm `h-8 pointer-coarse:h-10` plus a `p-1` wrapper (44 hit area). Change the hand-rolled `h-9` links to `<Button size="sm" asChild>`-style classes, or use the same `pointer-coarse:` rule. |

### P1

| # | Screen | File | What's wrong | Fix |
|---|---|---|---|---|
| P1-1 | Malayalam text everywhere | `app/layout.tsx` (Poppins `subsets:['latin']`), `styles.css` `--font-sans` | Poppins has no Malayalam glyphs, so they fall back to whatever font the phone has, at Poppins' tight line height. Shop names are cut after ~10 characters on cards (`x-malayalam-card.png`). | Load `Noto_Sans_Malayalam` (`next/font/google`, weights 400/600, `variable: '--font-ml'`, `display:'swap'`, `preload:false`). Set `--font-sans: var(--font-poppins), var(--font-ml), ui-sans-serif, system-ui, sans-serif`. Add `:lang(ml), .ml { line-height: 1.6 }`. Replace `truncate` on user-written text (shop names, offer titles, addresses) with `line-clamp-2 break-words`. Drop Poppins weight 700 unless it is used (only `CountBadge` uses it, and 600 is fine there). |
| P1-2 | Feed offer card | `components/offer-card.tsx`, `components/photo-frame.tsx` | (a) A single poster is a half-width tile (~160 px on a 360 phone), so the main content of the card is tiny (`m-home.png`). (b) The like and share pills in the header squeeze the shop name. (c) The meta line wraps with an orphan "· 7 Dec at 8:03 PM". (d) The photo strip is a `div onClick`, which the keyboard can't reach. | (a) Tiles on phones: one photo → `w-full max-w-[400px]`; two or more → `w-[78%]` with a peek of the next, snap. Keep the half-width tiles from `sm`. (b) Header = avatar + name (`line-clamp-1`, now with room) + share only. Move like + count into an action row under the photo (`[♡ 3] ……… [Get coupon]`). (c) Use `ago()` ("2 d ago") and `whitespace-nowrap`, and render the separator as `before:content-['·'] before:mx-1`. (d) Wrap each tile in `<Link href>` (the double-tap still works with `onClick` + `preventDefault` on the second tap) or add `role="link" tabIndex={0}` + Enter handler. |
| P1-3 | Shop dashboard nav (phone) | `features/shop-dashboard/shop-shell.tsx` | (a) The drawer is a plain `div`: no focus trap, no Esc, the background still scrolls, and no `aria-modal`. (b) The hamburger at the top left is out of thumb reach, and PRD §3 says the 5th tab is "More". (c) `grid-cols-4` is hard-coded: staff with fewer permissions get empty gaps. (d) The Orders tab shows for shops with no Delivery. (e) The drawer lacks "Open Adsapp as a customer". | Turn the drawer into a `Sheet` (native `<dialog>`), or add a `side="left"` variant to `Sheet` (§2). Bottom tabs: Home, Orders *or* Items (Orders only when the shop has Delivery, from `/shop` flags), Redeem, Offers, **More** (opens the sheet with the full `navList` + customer link + logout). Grid: `grid-flow-col auto-cols-fr`. Keep the hamburger only on tablet. |
| P1-4 | Dashboard home | `features/shop-dashboard/home-view.tsx` | The shop name appears twice (top bar + h1). The main actions (New offer, Redeem) sit at the bottom. Two "0 orders" tiles and a large "Not taking orders" empty card take the first screen for shops without Delivery (`m-dash.png`). | h1 → "Today" (subtitle = date). Right after the status card, add 2 large buttons in a row: `Button size="lg" leftIcon={Plus}` "New offer" and `variant="soft"` "Redeem coupon". If there is no Delivery: hide both order tiles and the orders card, and show one `Notice tone="info"` row "Take home-delivery orders → See packages". Tiles: 2-up grid with label above the number (`text-sm text-muted`, then `text-2xl font-semibold tabular-nums`). |
| P1-5 | Offer form | `features/offers/offer-form.tsx` | `datetime-local` shows "dd/mm/yyyy, --:--" and **24 h time (16:43)**, while the rest of the app uses 12 h. The percent field has no "%" suffix. Save buttons are right-aligned and wrap onto two lines; on phones they belong in a sticky bar (`m-dash-offer-new.png`). | Dates: `Input type="date"` + a time `Select` with 12 h values in 15-minute steps ("9:00 AM"). For the end date add preset chips: `Chip` "3 days", "1 week", "2 weeks", "Custom". Percent: add a `SuffixInput` (§2) with "%"; flat amount uses `PrefixInput prefix="₹"`. Actions: `sticky bottom-16 lg:bottom-0 bg-surface border-t border-line p-3 flex gap-3` with "Save draft" (outline, flex-1) and "Publish" (primary, flex-[2]). |
| P1-6 | Billing + `/business` | `features/shop-settings/billing-view.tsx`, `features/business/business-view.tsx` (`PackageGroups`) | Ten package cards, each repeating 6–9 feature lines, about 5,000 px tall on a phone (`m-dash-billing.png`, `m-business.png`). Levels are out of order (Basic shows before 5 posts). "Most reach" is on 3 cards. A full staff meter (1 of 1) is red, as if something were wrong. | A picker built from levels + add-ons: `Segmented` level (Free · 5 posts · Basic · Premium, in plan `order`). Then two `Switch` rows, "+ Appointments" and "+ Delivery", disabled when that combination doesn't exist. Then **one** result card with price, GST line, a feature list that marks what changed, and a CTA. Below it, a "Compare all" link opens a `Sheet` with a table. `UsageMeter`: when `used === limit`, use `warning`, not `danger`; reserve danger for `used > limit`. |
| P1-7 | Insights | `features/insights/insights-view.tsx`, `metric-chart.tsx` | The range segments wrap to 2 lines at 360. "No data for the previous 30 days" repeats under all 8 charts. The offers table overflows sideways ("Coupon taps" is cut off). The page is 3,500 px tall (`m-dash-insights.png`). | Range: `Segmented className="w-full [&>label]:flex-1"` with labels "7 days / 30 days / 90 days". Metrics: a 2-column grid of stat tiles (label, number, change chip), with a tap opening the chart in a `Sheet`. Show the change line only when the previous value isn't null. Offers table → on `<sm` a list of rows (title, then `views · taps · claims` in `text-sm text-muted tabular-nums`). |
| P1-8 | Redeem | `features/redeem/redeem-view.tsx` | The placeholder "K7MX4PQR" looks like a code already typed. Recent rows show "by —" and "Customer". | Placeholder "Type the 8-letter code". Input: `h-14 font-mono text-xl uppercase tracking-[0.2em]` with `autoCapitalize="characters" autoCorrect="off" spellCheck={false}`. Hide "by …" when there is no staff name; show the first name, or "A customer". |
| P1-9 | Delivery settings (no add-on) | `features/shop-settings/delivery-view.tsx` | The whole greyed-out form shows under the upsell, and the disabled Save button runs past the right edge of the screen (`m-dash-delivery.png`). The upsell text is squeezed into a narrow column beside the button. | If there is no add-on, show only the upsell card: the text gets full width, the button goes on its own row (`flex-col sm:flex-row`). Put the saved settings in a `<details>` "Your saved settings". Form actions go inside the card on phones (`px-4 sm:px-0`), or use the sticky bar from P1-5. |
| P1-10 | Error/404 pages | `apps/web/src/app/**`, `apps/admin/src/app/**` | There is no `error.tsx`, `global-error.tsx` or root `not-found.tsx`, so a render crash shows Next's bare error screen with no way back. | Add `app/(customer)/error.tsx`, `app/shop/(dashboard)/error.tsx`, `app/global-error.tsx` and `app/not-found.tsx` (web), and `(panel)/error.tsx` + `not-found.tsx` (admin), each using `ErrorState onRetry={reset}` / `EmptyState` inside the shell, with a "Go home" button. |
| P1-11 | Keyboard | `AppShell`, `ShopShell`, `apps/admin/src/components/admin-shell.tsx`, `apps/admin/src/components/data-table.tsx` | There is no skip link: 14 Tabs go through the bell and 12 category buttons before the feed. Admin table rows are `tr onClick`, which the keyboard can't reach. | First child of each shell: `<a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:shadow-pop">Skip to content</a>`. DataTable: add an `rowHref` prop and render the first cell as a `<Link>` (with a stretched-link `after:absolute after:inset-0` on a `relative` row). |
| P1-12 | Select fields | `packages/ui/src/field.tsx` `Select` | `appearance-none` removes the native arrow and nothing replaces it, so "All categories" looks like a text field (`m-shops.png`). | Wrap it in `relative` and add `<ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />`. |
| P1-13 | Shop page details | `shop-hero.tsx` (address card), `shop-view.tsx` | The address is cut to "Seaport-Ai…" with 3 icon buttons beside it. An "Items 0" tab shows for shops without delivery and without items. | Address card on `<sm`: text full width (`line-clamp-2`), action buttons in a row below with labels (`Directions`, `Call`, `WhatsApp`, as `Button variant="outline" size="sm"` with an icon). Hide the Items tab when `items.length === 0 && !canOrder`. |
| P1-14 | Text contrast | `field.tsx` (`placeholder:text-muted/80` = 3.5:1) | Placeholder text is below 4.5:1. | `placeholder:text-muted`. Never put the only instruction in a placeholder. |
| P1-15 | 12 h vs 24 h time | `timings-editor.tsx`, `delivery-view.tsx`, `shop-orders-views.tsx` (native `type="time"`/`date`) | Chrome shows 24 h ("10:00", "20:00") on these screens, unlike "9 AM – 9 PM" on the shop page. | A shared `TimeSelect` (§2): 12 h options in 15- or 30-minute steps, with value `HH:mm`. Use it for timings, delivery hours, offer times and appointment sessions. |

### P2

| # | Where | Fix |
|---|---|---|
| P2-1 | `shop-list-card.tsx` "1 offers" | `plural(shop.liveOffers, 'offer')`. Check every count label (`grep -rn "} offers\|} items\|} followers"`). |
| P2-2 | Phone bottom navs (`mobile-bars.tsx`, `shop-shell.tsx`) | Labels `text-[11px]` → `text-xs` (12 px). Active state: a pill behind the icon (`rounded-full bg-primary-soft px-4 py-1`) as well as the colour, which is clearer for first-time users. |
| P2-3 | Category strip (`feed/category-strip.tsx`) | Tapping the selected category again to clear it is hidden. When one is selected, prepend an "All" item. On `md+` add prev/next `IconButton`s (mouse users can't scroll sideways). |
| P2-4 | Full-bleed cards on phones | Cards touch the screen edges yet keep 10 px corners, which looks clipped. Choose one rule: `rounded-none sm:rounded-card` for full-bleed sections (feed cards, lists) **or** a 12 px gutter (`px-3`) on `main`. Recommendation: gutter `px-3`, keep the radius. |
| P2-5 | Feed "Show more offers" (`home-view.tsx`) | Auto-load with `IntersectionObserver` for the first 3 pages, then keep the button (saves data on 2G). |
| P2-6 | Profile (`profile-view.tsx`) | "Delete account" in red at the same weight as Log out → move it to the bottom of the link list as a plain `text-muted` row. Destructive actions shouldn't be the second-loudest thing on the page. |
| P2-7 | Offers list (`offers-view.tsx`) | "End" is a borderless ghost button right next to "Pause". Use `variant="danger-soft"` and keep the confirm. The tabs row cuts off "Ended"; add a right-edge fade `mask-image: linear-gradient(to right, #000 85%, transparent)` to scrollable `Tabs` so it reads as scrollable. |
| P2-8 | `Img` (`packages/ui/src/img.tsx`) | No `width`/`height`, so layout can shift wherever the parent has no aspect box (shop About photos have one; cart thumbnails are fixed). Require `aspect-*` or size classes on every use. Add `decoding="async"`. Give the first feed poster `fetchPriority="high"` and no lazy loading (largest paint). |
| P2-9 | Skeleton colour `#e4e4e4` hard-coded in 6 files | Add a token `--color-skeleton: #e4e4e4` and use `bg-skeleton`. Same for hover hex values (`#d9e2ff`, `#e7e7e7`, `#ad2227`, `#bd1788`): add `primary-soft-hover`, `canvas-hover`, `danger-hover`, `accent-hover` tokens. |
| P2-10 | Toaster (`providers.tsx`) | `position="top-center"` covers the location bar on phones. Use `position="bottom-center"` with `offset={{ bottom: 88 }}` on `<md` (above the bottom nav). Keep `richColors`. |
| P2-11 | Desktop home rail | "Find what you love" lists one shop and then a big "Discover more" button. Show up to 5, and hide the card when there are 0. "List your business / Grow your business" says the same thing twice; make the subtitle "Free to start · 2 min". |
| P2-12 | Dev overlay | The Next dev "N" badge covers the Home tab in every phone screenshot. Dev only, but testers will mistake it for a bug: set `devIndicators: false` in `next.config`, or position it bottom-right. |

### Payment trust (billing, WhatsApp recharge, paid events)
Before opening Razorpay, always show a summary card: item, period, price **excl. GST**, GST 18 %, **total** (all `rupees()`, `tabular-nums`, right-aligned). Then "Pay ₹X securely" (primary, `Lock` icon), "Payments by Razorpay · UPI, cards, netbanking" in `text-sm text-muted`, and a link to refund terms. After paying, show a "Confirming payment…" state until `/verify` returns; never show "Paid" before that. On failure: `Notice tone="danger"` "Payment not completed. You were not charged." with **Try again**. Show invoice links next to each payment.

---

## 2. Design-system gaps (`packages/ui`)

PRD §4 lists components that don't exist yet. These are needed by the new screens:

| Gap | Spec |
|---|---|
| Token `line-strong` | `#8a8a8a`, for control borders and the switch off track (P0-5). |
| Tokens for hover and skeleton | `primary-soft-hover #d9e2ff`, `canvas-hover #e7e7e7`, `danger-hover #ad2227`, `accent-hover #bd1788`, `skeleton #e4e4e4`. Then remove the hex values from components. |
| Type scale tokens | Today sizes are free-form (`text-[15px]`, `[17px]`, `[13px]`, `[28px]`). Add `--text-body: 15px/1.5`, `--text-small: 13px/1.45`, `--text-title: 18px/1.35`, `--text-page: 22px` (phone) / `28px` (sm+). Use `text-body` etc. |
| `pointer-coarse` hit areas | Built into Button/IconButton/Chip/Segmented (P0-6). |
| `Sheet side="left"` | A drawer variant (dashboard "More", admin mobile nav). Same native `<dialog>`. |
| `SuffixInput` | Mirror of `PrefixInput` ("%", "min", "km", "credits"). Better: one `AffixInput` with `prefix`/`suffix`. |
| `TimeSelect`, `DateField` | 12 h options, value `HH:mm`; `DateField` = native date input with an "Today / Tomorrow / pick" chip row. |
| `StatTile` | `{label, value, change?, icon?, href?}`: label `text-sm text-muted`, value `text-2xl font-semibold tabular-nums`, change chip success/danger. Used by dashboard, insights, admin overview, WhatsApp credits, appointments board. |
| `Money` | `<Money paise={…} />` → `rupees()`, `tabular-nums`, optional `strike` (MRP). Stops hand-formatting ₹. |
| `Countdown` | Exists as a hook (`use-countdown.ts`); wrap it as a component for "Going live in 42:10" and OTP/rate-limit waits. |
| `ListRow` / `LinkRow` | `profile-view.tsx` has a private `LinkRow`. Move it to ui: `min-h-14`, icon, title, subtitle, trailing (chevron/badge/switch). Most new settings screens are lists of these. |
| `Timeline` | Order status, appointment status, banner/video review status. `orders.tsx` has one; move it to ui. |
| `ImageUpload` | `components/image-field.tsx` covers one image. Generalise it to 1–N with reorder (banners 1, offers 3, reel-request photos). |
| `QueueCard` (admin) | Media preview left, facts, then `Approve / Reject (reason) / Skip`, plus `J/K` keys. See §3.10. |
| `StickyActionBar` | `sticky bottom-16 lg:bottom-0 border-t border-line bg-surface p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] flex gap-3`. Use it for every long form on phones. |
| `ScrollFade` utility | `mask-image` right fade for scrollable Tabs, CategoryStrip and chip rows. |
| Error boundaries | Shared `RouteError` (wraps `ErrorState` + `reset`) for the `error.tsx` files. |

Rules to write into PRD §4 so new screens stay consistent:
- **One primary button per screen.** Secondary is `soft` or `outline`. Destructive is `danger-soft` + `ConfirmDialog`.
- **Page padding:** phone `px-3` (or full-bleed sections), cards `p-4 sm:p-[18px]`, vertical stack `gap-4 sm:gap-6`.
- **Numbers:** `tabular-nums`, Indian grouping (`toLocaleString('en-IN')`), money only through `rupees()`/`Money`, counts through `plural()`.
- **Time:** 12 h "9:30 AM" everywhere, IST. Relative time (`ago()`) in feeds, absolute time in detail and history.
- **User text:** `line-clamp-2 break-words`, never `truncate` on a name or title.
- **States:** every list shows a skeleton (not a spinner), `EmptyState` with one action, and `ErrorState` with retry. Use spinners only inside buttons.

---

## 3. Guidance for screens still to build

Reuse key: **OC** `components/offer-card.tsx`, **PF** `components/photo-frame.tsx`, **LB** `components/like-button.tsx`, **SB** `components/share-button.tsx`, **PH** `components/page-header.tsx`, **IF** `components/image-field.tsx`, **RS** `features/report/report-sheet.tsx`, **LG** `features/auth/login-gate.tsx` (`requireLogin`), **RZ** `lib/razorpay.ts`, **ui** = `@adsapp/ui` (`Card`, `Tabs`, `Chip`, `Segmented`, `Sheet`, `ConfirmDialog`, `Notice`, `EmptyState`, `ErrorState`, `Skeleton`, `Badge`, `UsageMeter`, `Switch`, `Field`), **DT** admin `components/data-table.tsx`, **RD** admin `components/reason-dialog.tsx`.

Every screen needs: a skeleton while loading, `EmptyState` + one action when empty, `ErrorState onRetry`, and the server error codes mapped in `packages/api/src/messages.ts`.

### 3.1 Events feed + event page + post event (`features/events/*`, in progress)
```
[≡ Kakkanad ▾        🔍 🔔]
[ Today ][ This week ][ Free ][ Paid ]     ← Chip row, ScrollFade
┌───────────────────────────────┐
│ [poster 16:9, full width]     │
│ SAT 21 DEC · 6:00 PM          │  ← text-small font-semibold text-accent-ink
│ Kochi Food Fest (line-clamp-2)│
│ 📍 Marine Drive · 2.4 km      │
│ ₹199 / Free        ♡ 12   ↗   │
└───────────────────────────────┘
```
- Card: reuse the **OC** layout (Card p-4, avatar header for the organiser) but with a date "stamp" instead of a discount badge. **LB** and **SB** go in the bottom action row, as in P1-2. Poster via **PF** `layout="carousel"` (one image).
- Event page: **PF** carousel, a facts list (`KeyValue`: when, where with a Directions button, organiser, price), sticky bottom CTA "Get pass ₹199" / "Interested", and a report link (**RS**).
- Post event (multi-step `Sheet` on phones, page on laptop): 1 Details (title, category chips) → 2 When and where (`DateField` + `TimeSelect`, place via `components/place-search.tsx`) → 3 Poster (**IF**) → 4 Pay and submit, using the payment trust block in §1. Show a `Progress` bar. The final state is a "Sent for review" `Timeline` (Submitted → In review → Live).
- My events: `Tabs` Live / In review / Past, rows with a status `Badge`, and the rejection reason in a `Notice tone="danger"`.

### 3.2 Videos feed (U-24–27, S-20)
```
[ For you ][ Nearby ][ Newest ]           ← Segmented, full width
┌────────┐ ┌────────┐
│ 9:16   │ │ 9:16   │   2-col grid (phone), 3–4 col (laptop)
│ thumb ▶│ │ thumb  │   thumbnail only (YouTube i.ytimg), NOT the iframe
│@creator│ │Shop    │
└────────┘ └────────┘
```
- Grid of thumbnails (`aspect-[9/16] rounded-card object-cover`, play badge, creator/shop name as an overlay on `bg-gradient-to-t from-black/60`). Tapping opens a full-screen viewer (`Sheet` full height on phones) that embeds `youtube-nocookie.com/embed/{id}?playsinline=1` **only when opened**; no iframes in the feed (2G data, layout shift). Show "Paid partnership" as `Badge tone="warning"` on the card and in the viewer.
- Post a video: one field "Paste a YouTube Shorts link" → preview card (`videoPreviewSchema`: thumb, title) → caption `Textarea` → Post. Errors show on the field (not a Short, private, already posted). Shop version (S-20) lives in the dashboard under Offers → "Videos" tab, with a `UsageMeter` for the package's video limit.
- States: `myVideoListSchema.reason` `creator_required` → `Notice` "Only approved creators can post videos" + "Apply" link. `blocked` → danger notice with the reason.

### 3.3 Likes
- One component: **LB** (`like-button.tsx`). Two variants only: `round` (44 px pill with the count, on cards) and `inline` (detail pages). Fill the heart with `accent-strong`, use `animate-like-burst` on double-tap, `aria-pressed`, and the label "Like, 3 likes".
- The count goes through `toLocaleString('en-IN')`; compact above 9,999 ("12.4K"). Optimistic update, rolled back with a toast on error. Guests go through **LG** `requireLogin(() => like())`.
- "Liked" list: Profile → "Liked" `LinkRow` → `Tabs` Offers / Events / Videos, reusing the existing cards. No share count anywhere (decided 4 Dec).

### 3.4 Places / pincode chips (U-38)
```
Location sheet
[ ⌖ Use my current location ]
[ 🔍 Area name or 6-digit PIN    ]
Popular near you
(Kakkanad 682030)(Edappally 682024)(Aluva 683101) …   ← Chip, wrap, max 8
Show results within  [1][3][5][10][20][30] km
```
- Put the chips in `features/location/location-sheet.tsx` under the search field (`components/place-search.tsx`). Chip label = place name, with the PIN in `text-muted` beside it. Picking one sets centre + radius and closes the sheet. The pill then reads "Edappally · 682024".
- Search: if the input is 6 digits, search by PIN at once; else wait for 2+ letters, with a 250 ms debounce. Results are a list of `ListRow` (name, district, "42 shops").
- Shop wizard location step: a PIN field (`inputMode="numeric" maxLength={6}`) that, once valid, shows "Kakkanad, Ernakulam ✓" below it. An unknown PIN shows a field error from the server.
- Admin: remove the city/area screens; add a "Place / PIN" filter (text input) to the shops filters.

### 3.5 Appointment booking (customer)
```
Shop page → [ Book a token ] (primary, shown only when the shop has Appointments)
Sheet "Book a token"
Date   (Today)(Tomorrow)(Fri 12)…       ← Chip row; last bookable day shown:
                                          "Bookings open until Sun 15 Dec"
Session
┌ Morning 9–11 AM        8 left   ○ ┐   ← radio cards (cart address style)
├ Evening 2–5 PM         Full       ┤   ← disabled, "Full · try evening"
Name  [ Ravi            ]
Phone [ +91 98765 43210 ] (prefilled)
[ Book token ]  (StickyActionBar)
```
- Success screen: a big token number (`text-5xl font-bold tabular-nums`, like the wallet coupon code), "Expected **9:45–10:30 AM**" (**always a window, never an exact time**), status `Badge` (Waiting for approval / Confirmed), shop card with Directions/Call, and Cancel (`ConfirmDialog` with an optional reason).
- "My tokens": a new Profile row, or a Wallet tab "Tokens" (better: the wallet becomes "Coupons & tokens"). `Tabs` Upcoming / Past.
- Errors: the 2-tokens-per-day limit → `Notice` with a link to the existing tokens; session full → refresh the sessions and keep the form values. Guests go through **LG**.
- Reuse: the radio-card pattern from `features/cart/cart-view.tsx` (address picker), `Chip`, `Field`, `PrefixInput`, `Timeline` (Booked → Confirmed → Done).

### 3.6 Appointments board (shop) + settings
```
Appointments            [ Today ▾ ]  [+ Walk-in]
Morning 9–11 · 14 of 20
┌──────────────────────────────────────┐
│ #12  Anu K.   9:40–10:20   Waiting   │ [✓ Confirm] [✕]
│ #13  Rahul    9:45–10:30   Confirmed │ [Done] [No-show]
└──────────────────────────────────────┘
Evening 2–5 · 3 of 30   (collapsed)
```
- Dashboard tab (phone bottom nav: it replaces Orders when the shop has Appointments and not Delivery; with both, it goes into "More" with a badge). `Tabs` per session, or collapsible sections; one row per token with the token number in `font-mono text-lg font-semibold`. Row actions come from the server's allowed statuses (same pattern as `shop-orders/order-actions.tsx`). Poll every 15 s, with the chime from `lib/chime.ts` for new bookings.
- Walk-in: a `Sheet` with name and phone (optional). It can go past the session limit; show "Extra token #51" as `Badge tone="warning"`.
- Settings page: `Switch` "Approve bookings automatically", minutes per person (`SuffixInput` "min"), a weekly sessions editor (reuse `features/shop-setup/timings-editor.tsx` with `TimeSelect`), and a live preview "9–11 AM = tokens #1–#20".
- No add-on → the same upsell pattern as Delivery (P1-9), linking to the billing picker with "+ Appointments" pre-ticked.

### 3.7 WhatsApp order alerts: settings, credits, recharge (S-25, owner only)
```
WhatsApp alerts
┌ Order alerts on WhatsApp        [ on ] ┐
│ Sent to +91 98765 43210  Change        │
└────────────────────────────────────────┘
┌ Credits                                 ┐
│  86  this month (package, ends 31 Dec)  │  ← StatTile ×2
│ 200  bought (never expire)              │
│ 1 alert = 1 credit                      │
│ [ Buy credits ]                         │
└─────────────────────────────────────────┘
History  (Recharge +100 · Order #A12 −1 · Refund +1 …)
```
- Number change = the existing OTP flow (`features/auth/otp-steps.tsx` `ContactStep lockChannel` + `CodeStep`).
- Paused states (`whatsappPausedReason`): `Notice tone="warning"` with the reason and the fix ("No credits left: orders still arrive in the app. Buy credits"). Never suggest that orders are blocked.
- Recharge: a `Sheet` of pack radio cards (`100 credits · ₹X · ₹Y per alert`). Packs priced 0 are **hidden**; if none are on sale, show "Credit packs aren't on sale yet". Pay with the payment trust block (§1) and **RZ**. History = `ListRow`s with `+`/`−` amounts in `text-success`/`text-ink`, `tabular-nums`, and "Load more".
- Placement: dashboard nav "WhatsApp alerts" (owner only), plus a credits `StatTile` on the dashboard home when Delivery is on. Low balance (≤ 10) → `Badge tone="warning"` on the nav item.

### 3.8 Banners (shop creates, admin reviews)
- Shop "Banners" page: `UsageMeter` (package banner limit), list of banners with a 1600×600 preview (`aspect-[8/3] rounded-card`), status `Badge` (In review / Scheduled / Live / Rejected + reason), and run dates.
- Create: **IF** with a fixed 8:3 crop guide and the hint "1600 × 600, keep text in the middle 80 %", "Opens" `Select` (shop page or one of my live offers), start/end (`DateField`, max days from `BANNER_LIMITS.MAX_DAYS` shown as a hint), and a preview of how it looks in `features/feed/banner-carousel.tsx` at 360 px. Submit → "Sent for review" `Timeline`.
- Home carousel (`banner-carousel.tsx`): `aspect-[8/3]`, dots, auto-advance 5 s (paused on touch and for reduced motion), the first image eager and the rest lazy, a skeleton of the same aspect, and the section hidden when there are 0 banners.

### 3.9 Creators + reel requests
- Creator apply (customer side): Profile → "Become a creator" → a 3-step form (channel link, YouTube Studio screenshots via **IF** multi, home PIN from §3.4) → "Application in review" `Timeline`. No verification-code step (dropped 2 Dec).
- Creator dashboard: `StatTile`s (people who used my code, points, **rank in district**), "My code" (large mono, copy and share), and `Tabs` Videos / Reel requests.
- Reel requests (shop posts, creators respond): shop form = brief `Textarea`, photos (**IF**), budget (`PrefixInput ₹`, optional), contact via Call or WhatsApp. Creator list = cards with shop avatar, brief (`line-clamp-3`), distance and posted ago, and actions "Call" / "WhatsApp" (`via` from `reelRequestContactSchema`). The shop's list = `Tabs` Open / Closed, with "Close request" in a `ConfirmDialog`.
- Everything is behind the server switches (`creatorsEnabled`, `creatorCodesEnabled`, `reelRequestsEnabled`): when a switch is off, hide the entry points entirely (no dead buttons).

### 3.10 Admin queues (videos, events, banners, creators)
```
Videos  [Open 23][All]   Status ▾  Reason ▾            J/K next/prev
┌─────────────┬───────────────────────────────────────┐
│ list (DT)   │  QueueCard                            │
│ ▸ thumb title│  [9:16 thumb / banner / poster]      │
│   3 reports  │  Poster: Anu K. · 4 videos · 0 strikes│
│   thumb …    │  Reports: spam ×2, misleading ×1      │
│              │  [Dismiss] [Hide] [Remove ▾] [Block]  │
└─────────────┴───────────────────────────────────────┘
```
- Laptop: a master–detail split (`grid-cols-[380px_1fr]`). The list is **DT** (`rowHref` from P1-11), with the selected row `bg-primary-soft`. Detail = the new `QueueCard`. Actions come from the server enums (`videoActionSchema`, `bannerActionSchema`, …); anything destructive opens **RD** (reason required). After an action, move to the next item automatically and show a toast with **Undo** where the API supports restore.
- Keyboard: `J`/`K` next/previous, `A` approve, `R` reject (opens **RD**). Show the shortcuts in a `?` popover.
- Support role: action buttons hidden; a `status: 'requested'` result → toast "Sent to the super admin for approval" (same as subscriptions).
- Media: thumbnails only in the list, the full image or iframe only in the detail. Reuse `features/moderation/moderation-view.tsx` grouping (most reported first) and `components/status.tsx` badges.
- Nav: one "Review" group in `admin-shell.tsx` (Reports, Videos, Events, Banners, Creators), each with a `CountBadge` of open items.

### 3.11 Admin package & price editor (`features/setup/plans-view.tsx`)
Today the editor is a 3-column grid of 10 forms, each with its own save. Make it a **table**: rows = limits (live posts, coupons, banners, videos, staff, WhatsApp credits/month, Appointments ✓, Delivery ✓, **price ₹/month**), columns = the 10 packages, grouped under level headers (sticky first column, `overflow-x-auto`). Cells are inline `Input`s (`h-9 text-right tabular-nums`, laptop-only tool, so 36 px is fine here).
- One sticky "Review changes (4)" bar → a `Sheet` showing a before → after diff per cell, then Save. Lowering a limit shows "N shops are above the new limit; nothing is deleted, they can't add more".
- A price of 0 on a paid package → that cell gets `Badge tone="warning"` "Not on sale".
- WhatsApp packs: a small table below (code, credits, price, on sale) with the same edit → review → save flow. Platform settings (`maxItemsPerShop`, `bannerReachKm`, place threshold, feature switches) go in a separate card of `Field`s + `Switch`es with hints showing the allowed range.
- Non-super-admins: the same table, read-only (`fieldset disabled`), plus the `Notice` "Only the super admin can change these".
