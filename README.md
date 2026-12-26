# Adsapp frontend

The web apps for Adsapp: the end-user PWA with the shop dashboard (`apps/web`) and the admin panel (`apps/admin`). The spec is [docs/PRD.md](docs/PRD.md). The product rules live in the backend PRD (`../addsapp_BE/docs/PRD.md`).

## The one rule
 
**The server decides.** Forms check input with the same zod schemas the API uses (`@adsapp/shared`), but only for fast feedback. Every form still submits, and the API checks everything again. Server answers are shown on the screen:

- `VALIDATION_FAILED` issues go on their fields (`applyServerError` in `src/lib/forms.ts`).
- Domain codes get a message from the shared table (`packages/api/src/messages.ts`), or a screen-specific one.
- Buttons and limits come from server flags (`nextStatuses`, `itemsEnabled`, `usage`, `locked`, `paymentsEnabled`, `assignableRoles`). The UI may hide what the server says isn't allowed, but it still handles the refusal.

There are no fake logins, OTPs or payments, in development included.

## Layout

```
apps/web      Next.js: customer app (/) and shop dashboard (/shop/*)     :3100
apps/admin    Next.js: admin panel                                       :3101
apps/mobile   Capacitor Android app: a native shell that loads apps/web (see apps/mobile/README.md)
packages/ui   design tokens (Tailwind v4) and shared components
packages/api  typed fetch client, sessions and refresh, ApiError, error messages, uploads
docs/PRD.md   frontend spec: screens, API calls, server errors, build plan
```

`packages/shared` is a copy of the backend's `@adsapp/shared` (zod schemas, types, error codes), so this repo builds on its own. Don't edit it here: change it in the backend, then run `pnpm sync:shared` (the repos side by side). turbo builds it before the apps. The build also splits each module into helpers and zod schemas (`scripts/split-shared.mjs`), so pages without a form don't download zod; for the same reason API calls name their response schema (`schema: 'feedPageSchema'`) instead of importing it.

Each screen is a **view** (`src/features/**`, props in, UI out) plus a **page** (`src/app/**`) that loads data with TanStack Query (`src/queries/*` in web, `src/lib/queries.ts` in admin).

## Run it

```bash
# 1. Backend (in ../addsapp_BE): infrastructure, API and worker
pnpm infra:up
pnpm --filter api dev          # API on :4001
pnpm --filter api dev:worker   # go-live timer, notifications, insights rollups

# 2. Frontend
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local
pnpm install
pnpm dev                        # web on :3100, admin on :3101
```

Logging in locally:

- **Customers and owners:** the API's test phones (`OTP_TEST_PHONES`, e.g. `9000000001`) with `OTP_TEST_CODE` (`123456`). Email codes go to Mailpit at http://localhost:8025. Ordering, booking and posting an event need the account's mobile number verified by a WhatsApp code, so an email login is asked to add one first.
- **Staff:** the login ID and temporary password from the owner's Staff page.
- **Admins:** an account made with the backend's `pnpm admin:create`, or invited from the panel. Each login also needs the code emailed to Mailpit.

No GPS on a laptop? The location sheet has a development-only "use the pilot area" button.

### Share it with ngrok

With the stack above running:

```bash
pnpm tunnel:all      # both: user app on your ngrok domain, admin panel on a Cloudflare quick tunnel
pnpm tunnel          # only the user app (ngrok)
pnpm tunnel:admin    # only the admin panel (cloudflared)
```

A free ngrok account has one domain, so the admin panel uses `cloudflared` (no account; a new random `….trycloudflare.com` address each run, no warning page). ngrok shows a "Visit Site" page once per browser. Admin login codes go to Mailpit at http://localhost:8025, on this computer. One tunnel per app is enough: in development each app calls the API on its own origin at `/dev-api/*` (a proxy route, `src/app/dev-api`, 404 in production) and serves local photos at `/adsapp-media/*` (a `next.config.ts` rewrite to the local S3), so login cookies, photos and uploads all work from any phone. No backend settings change. The worker must be running for uploads.

## Check it

```bash
pnpm typecheck && pnpm lint && pnpm test      # before calling anything done
pnpm build:check                              # a build with local addresses; also catches page and Suspense rules
pnpm e2e                                      # Playwright against the running local stack
PW_CHROMIUM_PATH=/usr/bin/chromium pnpm e2e   # with a system Chromium
```

The e2e tests use the real API; nothing is mocked. `e2e/coupon.spec.ts` skips itself when the test shop has no free coupon slot, because the plan limit (enforced by the server) would refuse the coupon.

## Configuration

| Variable | App | What it does |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | both | The API. Its `CORS_ORIGINS` must list this app's origin |
| `NEXT_PUBLIC_MEDIA_ORIGIN` | both | Where photos are served from (the origin of the API's `MEDIA_CDN_URL`). Pictures may only come from there and YouTube |
| `API_INTERNAL_URL` | web | The API as the Next.js server reaches it (server-rendered shop and offer pages) |
| `NEXT_PUBLIC_SITE_URL` | web | Share links and link previews |
| `NEXT_PUBLIC_WEB_URL` | admin | "Open shop page" links |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | both | Place search and the map. Empty: GPS and saved locations only |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | web | "Continue with Google". Empty: the button is hidden |
