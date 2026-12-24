# Design prompt: Adsapp, every screen on phone, tablet and laptop

Copy everything below the line into the design AI. If it has a length limit, send **Part A** (the brief and design system) first, then one group from **Part B** at a time (B1, then B2, B3 and so on), starting each message with "Continue the Adsapp design. Same design system as before."

---

## Part A: Brief

You are a senior product designer. Design the complete UI for **Adsapp**, a hyperlocal deals and shops app for India, launching first in **Kochi, Kerala**. People open it to see offers, coupons, events and videos from shops near them, claim coupons, order home delivery (cash on delivery) and book token appointments. Shop owners use the same web app to run their shop. The company runs a separate admin panel.

**What to deliver.** Every screen listed in Part B, each as **three frames**:

| Frame | Width | Layout |
|---|---|---|
| Phone | 390 px (must still work at 360 px) | Top bar + bottom tab bar. Single column. Sheets slide up from the bottom |
| Tablet | 834 px | Header with search. Left rail with icons only (labels on hover). Content in one column, up to 2-column grids. Sheets become centred dialogs |
| Laptop | 1440 px | Full header. 3 columns for customer screens (left nav, centre content, right rail). Dialogs instead of sheets |

For each screen also show the **loading** (skeletons that match the layout), **empty** and **error** state, plus any special states named in Part B. Use realistic Kerala content: shop names like "Ravi Fancy Store", "Malabar Bakes", "Kochi Mobiles"; places like Kakkanad, Edappally, Vyttila, Fort Kochi; prices in rupees (₹1,299); times in IST (10 Dec, 11:49 PM). Some shop and offer text may be in Malayalam, so the type must handle it.

**Product rules that shape the UI**
- **Browsing never needs a login.** Following, liking, claiming a coupon, ordering, booking, reporting and posting do. When a guest taps one of these, the login sheet opens and, after login, the action completes on the same screen.
- **Location first.** A first-time visitor sees a location prompt. The location pill in the header shows the area and the radius ("Kakkanad, Kochi · Within 10 km"). Radius choices: 1, 3, 5, 10, 20, 30, 50 km.
- **The server decides what's allowed.** Buttons, limits and badges appear only when allowed (e.g. "Cancel order" only while the shop hasn't accepted it). Design the "not allowed" versions too: hidden, disabled with a reason, or an upgrade card.
- Shares are never counted. Show a share button but no share number.
- Videos are YouTube links only. Show the thumbnail with a play button; the player loads only on tap.

### Visual style (match the existing app screenshot)

Clean, friendly and bright, like a modern Indian consumer app. Light grey page, white rounded cards with no heavy shadows (a 1 px `#E6E6E6` border or a very soft shadow), lots of white space, royal blue for actions and hot pink for highlights and badges. Rounded icon buttons in soft grey. Category icons sit in large soft-coloured circles.

**Colours**

| Token | Hex | Use |
|---|---|---|
| primary | `#3862FD` | Main buttons, links, active tab underline, "List your business" card |
| primary-soft / primary-ink | `#E6ECFF` / `#2F55E4` | Active nav background, secondary buttons ("Discover more"), avatar initials |
| accent | `#FF5BD4` | Decoration only (icon tints, illustrations, "40% off" glow) |
| accent-strong | `#D61F9B` | Number badges, "Following" button |
| accent-soft / accent-ink | `#FFE3F7` / `#A3127A` | Location pill background and text |
| canvas | `#F1F1F1` | Page background |
| surface | `#FFFFFF` | Cards, header |
| ink | `#111111` | Body text |
| muted | `#6B6B6B` | Secondary text, timestamps |
| line | `#E6E6E6` | Borders, dividers |
| success | `#0B7A37` on `#E3F6EA` | Live, delivered, redeemed |
| warning | `#B45309` on `#FEF3C7` | Pending, going live, ending soon |
| danger | `#C62A2F` on `#FDE8E8` | Rejected, suspended, errors |

Category circle tints (soft pastel backgrounds with a darker icon): blue, lavender, peach, orange, mint, pink.

**Type.** Poppins (with Noto Sans Malayalam as fallback). Body 14–16 px, card titles 18 px, page titles 22–28 px. Weights 400, 500 and 600.

**Shape and spacing.** 4 px grid. Cards: 10 px radius, 18 px padding. Buttons and inputs: 12 px radius. Pills, chips and avatars: fully round. Laptop column gap: 32 px. Tap targets at least 44 px. Text contrast at least 4.5:1. Visible focus rings for keyboard use.

**Icons.** Lucide-style outline icons, 1.75 px stroke.

### Components to define once and reuse

- Buttons: primary, soft, ghost, danger; sizes sm, md, lg; loading state
- Round 44 px grey icon button (like, share, notifications, cart)
- Input, textarea, select, checkbox, switch, 6-box OTP input, field with label, hint and error text
- Card, badge (pink number dot), status chip (success, warning, danger, neutral), avatar (logo, or initials on blue-soft circle)
- Tabs with a blue underline (All / Offers / Coupons), segmented control (Popular / Nearest / Newest), filter chip ("Open now" with a clock icon)
- Sheet (bottom sheet on phone, dialog on tablet and laptop), toast, confirm dialog
- **Offer card:** shop avatar, name, distance and posted time, like button with count, share button; discount chip ("40% off") and countdown ("Ends tomorrow"); title; poster in a 4:5 frame with 1–3 photos as a carousel with dots; a coupon strip at the bottom ("Coupon · 22 left" + "Get coupon" button)
- **Poster style** (when the offer has a designed poster, as in the screenshot): dark diagonal-striped card, small caps label "⚡ FLASH DEAL", huge pink glowing "40% off", title and shop name in white, a dashed ticket tear line with notches on the right
- **Coupon card:** ticket shape with notches, shop, offer, code in large monospace type, QR, validity, distance
- Shop card (photo, logo, name, category, distance, open/closed, follow), shop row (right rail: avatar, name, category, round follow button that turns pink when followed)
- Category strip (round icon + 2-line label, scrolls sideways, fades at the edge)
- Banner carousel (1600×600 area banners, dots)
- Location pill, location picker, radius picker
- Status timeline (vertical steps with time stamps)
- Empty state (simple line illustration in pink and blue, one sentence, one action)
- Upgrade card (soft blue, lock icon, "Available on Basic and above", "See packages")
- Data table (admin): sticky header, row hover, filters bar, pagination or "Load more"

### App shells

**Customer, laptop** (match the screenshot exactly):
- Header (white): blue square logo + "Adsapp" wordmark; location pill (pink pin icon in a pink circle, "Kakkanad, Kochi", "Within 10 km", chevron); wide grey search field "Search shops, offers or items"; round icon buttons for coupons and notifications (pink count badge); avatar + name + chevron.
- Left column (~275 px): a card with the blue "List your business · Grow your business" button and an "Open my shop dashboard" link (only for owners); below it a nav card: Home, Explore shops, Deals near you (pink count), Events, Videos, Online orders, Coupon wallet, Appointments, Following, Notifications (blue count), Settings. Active item has a blue-soft background.
- Centre (~655 px): page content.
- Right rail (~320 px): "Find what you love" card with nearby shop rows and follow buttons, and a "Discover more" soft button. Below it, "Events near you" (2–3 event rows).

**Customer, tablet:** same header, left rail of icons only, no right rail (its content moves into the page, e.g. a horizontal "Shops near you" strip on Home).

**Customer, phone:** top bar with the location pill (left) and the bell (right); search opens a full-screen search. Bottom tab bar: Home, Shops, Wallet, Orders, Profile. Events, videos and appointments are reached from the shortcut cards on Home and from Profile.

**Shop dashboard:** phone top bar shows the shop name and a status chip; bottom tab bar: Home, Orders, Redeem (raised centre button with a QR icon), Offers, More. Tablet: icon rail. Laptop: left sidebar with labels (Home, Orders, Redeem, Offers & coupons, Items, Appointments, Videos, Banners, Insights, Delivery, WhatsApp alerts, Staff, Billing, Shop profile, Help), content up to 1100 px wide. Staff logins see only Orders, Redeem, Offers and Items.

**Admin panel:** desktop tool. Laptop: fixed dark-navy or white sidebar grouped as Overview; Shops (New shops, Directory, Moderation, Banners); People (Users, Creators, Accounts); Money (Subscriptions, Payments, Revenue, Plans); Setup (Places & categories); Support (Tickets, Lookup); Approvals; Activity log. Top bar with global lookup and the admin's role chip. Tablet: collapsible sidebar. Phone: drawer menu, tables become stacked cards (secondary, but must be usable).

---

## Part B: Screens

### B1. Customer: discovery

1. **Home** (`/`). Shortcut cards row: "Book a token · Shops taking bookings", "Home delivery · Order from shops nearby", "Become a creator · For YouTube creators" (and "Events", "Videos" on phone). Area banner carousel. Category strip (Grocery & Supermarket, Restaurants & Cafés, Bakery & Sweets, Fashion & Clothing, Footwear, Mobiles & Electronics, Beauty & Salon…). Feed card with tabs All / Offers / Coupons, an "Open now" chip and Popular / Nearest / Newest. Infinite feed of offer cards, with event and video cards mixed in. States: first visit with no location (location prompt over a blurred feed), no offers within radius ("Nothing within 5 km. Try 10 km" with radius chips), end of feed.
2. **Location prompt and picker** (sheet). "Use my current location" (GPS), place search, drop a pin on a map, saved locations (logged in), radius picker. States: GPS denied (explain and offer search or pin), searching.
3. **Explore shops** (`/shops`). List ↔ map toggle; same filters plus category. Shop cards; premium shops first. Map view: pins, tapping a pin shows a shop card at the bottom. Empty: no shops in radius.
4. **Search** (`/search?q=`). Phone: full-screen search with recent searches and popular categories. Results tabs: Offers, Shops, Items. Empty: "No results for 'cake'".
5. **Shop page** (`/s/[slug]`). Cover banner, logo, name, category, verified/premium badge, distance, "Open now · Closes 9 PM" (or "Closed · Opens 10 AM"), Follow (pink when following), Call, WhatsApp, Directions, Share, overflow menu with Report. Tabs: Offers, Coupons, Items, Videos, About (timings table, map, address). Items: offer items first, filter and sort, "Add to cart" only if the shop delivers; delivery info strip (radius, fee, min order, free above). "Book appointment" button when the shop takes bookings. Floating cart bar ("2 items · ₹480 · View cart"). States: shop not found ("This shop isn't on Adsapp right now"), shop paused.
6. **Offer page** (`/s/[slug]/offers/[id]`), opened from shared links. Big poster carousel, discount, title, terms, valid from–to with countdown, linked items, "Get coupon" with coupons left, shop card, like, share, report. Coupon states: claimable, claimed ("In your wallet · View"), sold out, unavailable, your own shop (disabled with reason).
7. **Coupon claimed** (sheet). Celebration (confetti/scratch reveal), coupon card with code and QR, "Show this at the shop", "Open wallet".
8. **Login** (sheet). Step 1: phone number (+91) with "Send code on WhatsApp", or email, or "Continue with Google"; consent line with Terms and Privacy links. Step 2: 6-box OTP, resend countdown, "Use email instead". Error states: wrong code (attempts left), expired, too many attempts, locked (with retry time), WhatsApp unavailable (switch to email), account blocked. Step 3 for new accounts: name + optional creator code.

### B2. Customer: account and activity

9. **Coupon wallet** (`/wallet`). Tabs Active / Redeemed / Expired. Coupon cards with shop distance and today's timings. Tap opens full-screen coupon: very large code (for reading aloud), QR, brightness hint. Empty: "Claim coupons from shops near you".
10. **Cart** (`/cart`). One shop only (warn when adding from another shop). Quantity steppers, delivery address (saved locations + add new), phone, note to shop, subtotal, delivery fee, total, "Place order · Cash on delivery". Error states: outside delivery area (shows distance vs radius), shop not delivering now, below minimum order (shows how much more), item unavailable (strike those rows), price changed (show the new total and ask to confirm), address incomplete.
11. **Order placed** (confirmation): order number, shop, total, "Track order".
12. **Orders** (`/orders`). Tabs Active / Past. Order rows with shop, items count, total, status chip.
13. **Order detail** (`/orders/[id]`). Status timeline: Placed → Accepted → Preparing → Out for delivery → Delivered (or Rejected/Cancelled with reason). Items, totals, address, call the shop. "Cancel order" only while Placed (confirm dialog with reason).
14. **Appointments** (`/appointments`) and **detail** (`/appointments/[id]`). Upcoming / Past; token number shown large, shop, date, **time window** ("Between 10:00 and 11:00 AM", never an exact time), status (pending, confirmed, rejected, cancelled, completed, no show), cancel.
15. **Book a token** (`/s/[slug]/book`). Pick a day (chips for bookable days), pick a session (morning/evening, tokens left), confirm. States: session full, limit reached ("You can hold 2 tokens per day at this shop"), shop not taking bookings.
16. **Events** (`/events`) and **event detail** (`/events/[id]`). Event cards: poster, title, date and time, place, distance, like. Detail: photo carousel, description, map, organiser, share, report.
17. **Post an event** (`/events/new`), **My events** (`/events/mine`, `/events/mine/[id]`). Form: 1–3 photos, title, description, date, start/end time, place on map. Pay step (price + Razorpay). Draft / Live / Ended chips. After payment, date, time and place are locked (show lock icons). Delete warning: "No refund".
18. **Videos** (`/videos`) and **video page** (`/videos/[id]`). Vertical Shorts-style grid with thumbnails, channel, shop tag, like. Video page: thumbnail with big play button that becomes the YouTube player on tap.
19. **Post a video** (`/videos/new`), **My videos** (`/videos/mine`). Paste a YouTube link → preview card (thumbnail, title, channel) → post. Errors: invalid link, video unavailable, already posted, creators only.
20. **Become a creator** (`/creator`). Programme intro; apply with 1–3 channel screenshots; application status (pending, approved, rejected). Approved: creator dashboard with personal code, share link, points, district rank leaderboard. **Creator public page** (`/creators/[id]`).
21. **Notifications** (`/notifications`). Grouped Today / Earlier; unread dot; "Mark all read". Types: new offer from a followed shop, order status, appointment, coupon expiring.
22. **Profile and settings** (`/profile`). Avatar, name, phone and email (change by OTP), offer notifications switch, links to Saved locations, Following, Coins, Help, Privacy, Terms, Delete account, Log out. Phone shows here the links to Events, Videos and Appointments.
23. **Saved locations** (`/profile/locations`). List with map thumbnails, default badge, add/edit with map pin; limit of 10.
24. **Following** (`/profile/following`). Shops with mute and unfollow; paused shops greyed out.
25. **Delete account** (`/profile/delete`). Warning, OTP to own phone or email, confirm. Blocked state for shop owners.
26. **Help** (`/help`) and **ticket thread** (`/help/tickets/[id]`). Raise a ticket (topic, message, photo), ticket list with status, chat-style thread.
27. **Report** (sheet). Reason radio list, note, optional photo, submit. States: already reported, reporting off.
28. **List your business** (`/business`). Marketing landing for shop owners: hero, benefits, package cards (Free, 5 posts, Basic, Premium; add-ons Delivery and Appointments), FAQ, "Start free".
29. **Privacy** and **Terms**: long-form reading layout with a table of contents and grievance officer contact.

### B3. Shop dashboard: setup and daily work

30. **Owner sign-up** (`/shop/signup`). Steps: phone → OTP → email → OTP → consent. "Already registered? Log in instead".
31. **Shop login** (`/shop/login`). Tabs Owner (phone or email OTP) / Staff (login ID + password). Staff first login: set a new password. States: wrong password, locked with retry time, staff login disabled.
32. **Shop setup wizard** (`/shop/setup/[step]`). Progress bar; steps: Basics (name, category, description) → Location (map pin + address + pincode) → Photos (shop front, logo, cover, optional, "Skip") → Timings and contact (weekly hours with split shifts, WhatsApp number) → Preview and publish. Saved after every step. Errors: outside India, unknown pincode.
33. **Dashboard home** (`/shop`). Status card in every state: Setting up (missing items list), Going live (countdown "Live at 3:40 PM"), Live, Paused, Suspended (reason + contact support). Today's tiles: new orders, coupons redeemed, new followers, profile visits. Current package with usage bars. Quick links.
34. **Orders board** (`/shop/orders`). New (highlighted, with sound-alert toggle), In progress, History with status and date filters. Laptop: kanban columns. Phone: tabs.
35. **Order detail** (`/shop/orders/[id]`). Customer first name, phone, address with map, items, totals, timeline, next-step buttons (Accept, Start preparing, Out for delivery, Delivered), Reject/Cancel with reason.
36. **Redeem** (`/shop/redeem`). Camera QR scanner with a frame overlay, "Type code instead". Preview card (offer, customer first name, valid until) → big "Confirm redeem" → success tick. Errors: already redeemed (when), not your shop's coupon, expired. Recent 20 redemptions below.
37. **Offers and coupons** (`/shop/offers`). Filter by state: Draft, Scheduled, Live, Paused, Expired, Ended, Removed. Rows with cover thumbnail, dates, claims/redemptions, coupon on/off, actions (Publish, Pause, End). Usage bar "3 of 5 offers used". Free package: upgrade card.
38. **Create / edit offer** (`/shop/offers/new`, `/shop/offers/[id]`) and **new coupon** (`/shop/offers/new-coupon`). 1–3 photos (first is cover), title, discount type (percent, flat, buy X get Y, free item), terms, valid from–to, linked items, coupon (total limit, expiry). Live preview of the offer card beside the form on laptop. Locked state after first claim (discount, terms and dates read-only with a lock note; limit can only go up).
39. **Items** (`/shop/items`). Table/grid: photo, name, price, offer price, stock, hidden toggle; add/edit sheet; CSV import (upload, preview, errors by row, max 200). Locked state when the package has no Delivery: read-only + "Take orders with a Delivery package".
40. **Appointments board** (`/shop/appointments`) and **settings** (`/shop/appointments/settings`). Day picker, sessions with token lists (exact times and phone numbers), status actions (Confirm, Reject, Complete, No show), add walk-in, close/reopen a session or day. Settings: sessions per weekday, tokens per session, booking window.

### B4. Shop dashboard: growth and account

41. **Insights** (`/shop/insights`). Range 7 / 30 / 90 days. KPI tiles with change vs previous period (followers, visitors, coupon clicks, item clicks, buyers, claims, redemptions, orders) and line/bar charts; per-offer stats. Free package: blurred charts behind an upgrade card. Owner only.
42. **Videos** (`/shop/videos`). Shop's YouTube links: add, preview, remove.
43. **Area banners** (`/shop/banners`). Premium only. Upload 1600×600, link an offer, dates (max 30 days), status chips (Pending review, Live, Paused, Removed, Ended).
44. **Delivery** (`/shop/delivery`). On/off, delivery hours, prep time, radius (map circle), fee, minimum order, free above. Locked: "Needs a package with Delivery".
45. **WhatsApp order alerts** (`/shop/whatsapp`). Alert number with verify-by-OTP, on/off, credits left, buy credit packs, "Alerts paused: no credits".
46. **Staff** (`/shop/staff`). Staff list, add (name, optional username), temporary password shown once in a copy box, reset password, remove; plan limit.
47. **Billing** (`/shop/billing`). Current package and renewal date, usage bars, package cards to choose with add-ons, Razorpay pay step, cancel, payment history with GST invoice download. State: online payment off ("Contact support to upgrade").
48. **Shop profile** (`/shop/profile`). The wizard forms in edit mode, sectioned. Suspended: read-only.
49. **Change password** (`/shop/account/password`), staff only.
50. **Help** (`/shop/help`, `/shop/help/tickets/[id]`). Same as the customer help screens.
51. **Not available for staff**: the state a staff login sees on owner-only pages.

### B5. Admin panel

52. **Login** (`/login`): email + password → email OTP. **Set password** (`/setup-password`) from an invite link; expired link state.
53. **Overview** (`/`): tiles (shops live, going live today, new users, orders today, revenue this month, open reports, open tickets, pending approvals) and small trend charts.
54. **New shops** (`/shops/new`): waiting to go live first, then live in the last 7 days; shop photo, map pin, owner; Pause, Suspend, Restore with a reason dialog.
55. **Shop directory** (`/shops`) and **shop detail** (`/shops/[id]`): filters (search, status, package, area, category); detail tabs Profile, Offers, Items, Orders, Stats, with edit.
56. **Moderation** (`/moderation`, `/moderation/events`, `/moderation/videos`): reports grouped by shop, most reported first; evidence photos; actions Dismiss, Warn, Remove content, Pause, Suspend, Restore.
57. **Area banners review** (`/banners`): pending queue with banner preview, approve/reject.
58. **Users** (`/users`, `/users/[id]`): customers, owners, staff; detail with orders, coupons, follows; Block, Unblock, Delete. Support role sees masked phone and email.
59. **Creators** (`/creators`): applications with screenshots, approve/reject, leaderboard, programme switch.
60. **Lookup** (`/lookup`): one search box for order number, coupon code, phone, email or ID; typed result cards.
61. **Subscriptions** (`/subscriptions`): All / Expiring in 7 days / Payment failed; Grant, Extend, Cancel.
62. **Payments** (`/payments`): table, refund dialog.
63. **Revenue** (`/revenue`): by day, month, package or area; chart + table; CSV export.
64. **Plans and settings** (`/plans`): package limits table, prices, platform switches (super admin edits, others view only).
65. **Places and categories** (`/categories`): cities, areas (centre + radius on a map), categories with icons.
66. **Approvals** (`/approvals`): super admin's queue of requests from other admins (refunds, extensions, cancellations) with Approve/Reject; others see their own requests. Toast for requesters: "Sent to the super admin for approval".
67. **Tickets** (`/tickets`, `/tickets/[id]`): queue with status and assignee; thread with replies and yellow internal notes.
68. **Admin accounts** (`/accounts`): invite (email, role), edit, disable, enable, resend link; role chips (Super admin, Admin, Manager, Support).
69. **Activity log** (`/activity`): filters, rows with who, what, when, expandable before/after values.

For every admin screen, hide or disable the actions the current role can't use, and show the "requested, waiting for approval" variant of request-only actions.

---

**Output format.** For each screen: a title, the three frames side by side (phone 390, tablet 834, laptop 1440), then its extra states below at phone size. Keep one shared component library and colour styles across all screens so the result can be built in Next.js with Tailwind.
