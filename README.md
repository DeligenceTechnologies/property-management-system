# property-management-system

A property management web app with one portal for property managers and one for tenants: rent and
charges paid through Stripe, documents and notices, amenity bookings, guest QR passes and
maintenance requests, all on Supabase.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2-764ABC?logo=redux&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-supabase--js_2-3ECF8E?logo=supabase&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Checkout-635BFF?logo=stripe&logoColor=white)
![OneSignal](https://img.shields.io/badge/OneSignal-web_push-E54B4D)
![License](https://img.shields.io/badge/license-proprietary-lightgrey)

## Overview

Managers invite tenants by email, post documents and notices to one tenant, one building or every
building, raise one-off and monthly recurring charges, and approve amenity bookings, memberships
and escalated maintenance requests. Tenants set their password from the invitation, then pay their
dues through Stripe Checkout, download documents, read notices, book amenities, raise maintenance
requests and create QR guest passes that anyone can check at a public verification page. Tenants
get web push notifications through OneSignal when something new arrives for them.

The app is a single-page React app that talks to Supabase directly with the anon key. Anything that
needs a secret (Stripe, the Supabase service role, OneSignal) runs in Supabase Edge Functions.

## How it works

```mermaid
flowchart LR
    B[Browser] --> W[React SPA<br/>Vite, Redux, React Router]
    W -- anon key --> SB[(Supabase<br/>Auth, Postgres, Storage)]
    W -- functions.invoke --> IT[invite-tenant]
    W -- functions.invoke --> CC[create-checkout-session]
    W -- maintenance form --> MK[Make.com webhook]
    IT -- service role --> SB
    IT -- invite email --> T[Tenant<br/>/set-password]
    CC --> ST[Stripe Checkout]
    ST -- signed webhook --> SW[stripe-webhook]
    SW -- service role --> SB
    SB -- database events<br/>x-push-secret --> PN[send-push-notification]
    PN --> OS[OneSignal]
    OS -- web push --> B
```

- Pages call service modules in `src/services/*`, which use one shared Supabase client
  (`supabaseClient.js`). The signed-in user and profile live in Redux (`src/redux/slices/authSlice.js`).
- The role on the user's `profiles` row decides where they land after sign-in (`/manager` or
  `/tenant`); the Tenant / Manager switch on the login page does not.
- `invite-tenant` checks the caller is a manager, sends a Supabase Auth invitation that redirects to
  `/set-password`, and creates the tenant's `profiles` row. If the profile insert fails it deletes
  the new Auth user.
- `create-checkout-session` checks the caller is a tenant, loads the due from `payment_dues` (the
  browser sends only its id), creates a CAD Stripe Checkout Session and records a `payments` row
  with status `checkout_created`.
- `stripe-webhook` verifies the Stripe signature itself (HMAC-SHA256, 5-minute tolerance). On
  `checkout.session.completed` it marks the payment and the due as paid; on
  `checkout.session.expired` it marks the attempt cancelled.
- `send-push-notification` accepts only requests carrying the `x-push-secret` header. It re-reads
  the record before sending, so deleted, hidden or since-paid items do not notify, then sends to
  every matching tenant through OneSignal using the tenant's profile id as the external id.
- Tenant maintenance requests are posted to a Make.com webhook. Results are read back from the
  `Final_decision` and `MANAGER_APPROVAL(escalate)` tables; whatever fills those tables is not in
  this repo.
- Lists refresh by polling every 12 seconds while the tab is visible (`src/hooks/usePolling.js`).

## Features

### Manager portal

- **Dashboard** — tenants, communication items, amenity requests and payment records at a glance,
  with recent activity and quick actions.
- **Manage tenants** — paginated, filterable tenant list; invite a tenant by email; open a tenant to
  edit their details and see their documents and payments.
- **Communication centre** — send notifications and upload documents to one tenant, one building or
  all buildings; publish now or schedule for later; edit, hide or delete them.
- **Payments** — create payment dues for a tenant, cancel or restore unpaid dues, and see Stripe
  payment history. Paid status is set only by the Stripe webhook.
- **Recurring bills** — monthly bill schedules for a tenant, a property or all properties, with a
  bill day, due day, start and optional end date; pause, resume or end a schedule.
- **Amenities management** — approve or decline (with a reason) amenity bookings and membership
  requests; view approved, declined and active ones.
- **Maintenance requests** — review all tenants' requests and their status, and approve or reject
  requests escalated for manager approval.
- **Guest invitations** — review the guest passes tenants have created.

### Tenant portal

- **Dashboard** — payment dues, recent documents, notifications, property details and quick
  actions.
- **Rent and payments** — see dues and history, and pay a due through Stripe Checkout.
- **Documents** — search and download personal and building documents (time-limited signed URLs
  from a private `documents` bucket).
- **Notifications** — personal and building notices, with filters, read tracking and an unread
  badge.
- **Amenities** — book the party hall, meeting room, garden lawn or guest room in fixed time slots,
  or request a swimming pool or gym membership; cancel pending or approved bookings and pending
  membership requests.
- **Guest entry** — register a visit with one or more guests and a validity window, and get a QR
  pass; cancel a pass.
- **Maintenance** — raise a request (category, urgency, location, description) and track it.
- **Profile** — edit phone, emergency contact and household size; name, email and unit details are
  read-only and set by the manager.

### Shared

- **Invitation sign-up** — invited tenants set their password at `/set-password`.
- **Guest pass verification** — `/guest/verify/:token` is public and shows whether a pass is
  upcoming, active or expired. The QR code holds only this URL, no guest details.
- **Web push** — OneSignal notifications for new documents, notices and charges, payment-due
  reminders, and maintenance and amenity status changes.
- **Light and dark theme** — chosen in the profile page and applied before first paint.

## Tech stack

| Layer | Technology |
|---|---|
| Front end | React 19, Vite 8, React Router 7, Redux Toolkit 2, Tailwind CSS 4, lucide-react, qrcode.react |
| Back end | Supabase: Auth, Postgres, Storage, Edge Functions (Deno, TypeScript) |
| Payments | Stripe Checkout (CAD) and webhooks, called over the REST API |
| Push | OneSignal Web SDK v16 and REST API |
| Maintenance intake | Make.com webhook |
| Tooling | npm, ESLint 10 |
| Hosting | Vercel (front end), Supabase (functions and data) |

## Getting started

**Prerequisites:** Node.js and npm, a Supabase project that already has this app's schema (see
[Database / Supabase setup](#database--supabase-setup)), and the Supabase CLI to deploy the edge
functions. Stripe, OneSignal and Make.com accounts are needed for payments, push and maintenance
requests respectively.

```bash
git clone https://github.com/DeligenceTechnologies/property-management-system.git
cd property-management-system
npm install
# create .env.local with the variables in "Configuration"
npm run dev
```

| Service | URL |
|---|---|
| Web app (Vite dev server) | http://localhost:5173 |
| Edge functions | `https://<project-ref>.supabase.co/functions/v1/<function-name>` |

`npm run build` writes a production build to `dist/`; `npm run preview` serves it locally.

## Configuration

There is no `.env.example` in the repo. `.env`, `.env.*` and `*.local` are git-ignored, so put the
web app's variables in `.env.local`.

### Web app — `.env.local`

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key |
| `VITE_ONESIGNAL_APP_ID` | For push | OneSignal app id, substituted into `index.html` at build time |
| `VITE_MAINTENANCE_WEBHOOK_URL` | For maintenance | Make.com webhook that receives maintenance requests; without it, submitting a request shows an error |

### Edge functions — Supabase secrets

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically to
hosted Supabase Edge Functions. Set the rest with `supabase secrets set NAME=value`.

| Variable | Used by | Default | Description |
|---|---|---|---|
| `SUPABASE_URL` | all four | — | Supabase project URL |
| `SUPABASE_ANON_KEY` | `invite-tenant`, `create-checkout-session` | — | Verifies the caller's session |
| `SUPABASE_SERVICE_ROLE_KEY` | all four | — | Server-side writes |
| `STRIPE_SECRET_KEY` | `create-checkout-session` | — | Required; creates Checkout Sessions |
| `STRIPE_WEBHOOK_SECRET` | `stripe-webhook` | — | Required; verifies the `stripe-signature` header |
| `PUSH_WEBHOOK_SECRET` | `send-push-notification` | — | Required; must match the `x-push-secret` header the database sends |
| `ONESIGNAL_APP_ID` | `send-push-notification` | — | Required; OneSignal app id |
| `ONESIGNAL_APP_API_KEY` | `send-push-notification` | — | Required; OneSignal REST API key |
| `SITE_URL` | `invite-tenant`, `create-checkout-session`, `send-push-notification` | `http://localhost:5173` (not for push) | Public URL of the web app, used for the invitation redirect, Stripe success and cancel URLs, and push click links. `send-push-notification` has no default and requires HTTPS (plain HTTP only on `localhost` / `127.0.0.1`) |

## Database / Supabase setup

**The database schema is not in this repo** — there are no migrations, table definitions, RLS
policies or database functions. They must come from the existing Supabase project. From the code,
the app expects:

- **Tables:** `profiles` (with a `role` of `manager` or `tenant`), `documents`, `notifications`,
  `notification_reads`, `payment_dues`, `payments`, `billing_schedules`, `amenities`,
  `amenity_bookings`, `amenity_memberships`, `guest_visits`, `guest_members`, `Final_decision`
  and `MANAGER_APPROVAL(escalate)`.
- **Storage:** a private bucket named `documents`.
- **RPC functions:** `approve_amenity_booking`, `decline_amenity_booking`,
  `approve_amenity_membership`, `decline_amenity_membership`, `verify_guest_pass`,
  `update_own_tenant_profile` and `get_tenant_profiles_for_manager` (optional; the app falls back
  to querying `profiles`).
- **Database-side jobs, also not in the repo:** turning `billing_schedules` into `payment_dues`,
  publishing documents and notifications whose `scheduled_at` has passed, sending payment-due
  `REMINDER` events, and the database events that call `send-push-notification` with the
  `x-push-secret` header (the function's comments say the secret is kept in Supabase Vault).

Buildings are a fixed list (A, B, C and D) in `src/services/buildingService.js`, not a table.

## Usage

**Manager**

1. Sign in at `/`. You are sent to `/manager`.
2. **Manage Tenants → Add tenant**: enter name, email, phone, building, floor and flat. The tenant
   receives an invitation email.
3. **Communication**: choose a tenant, a building or all buildings, then send a notification or
   upload a document, now or at a scheduled time.
4. **Payments**: create a payment due for a tenant. **Recurring Bills**: set up a monthly charge.
5. **Amenities Management**: approve or decline pending bookings and membership requests.
6. **Maintenance Requests**: review requests and approve or reject escalated ones.
7. **Guest Invitations**: see the passes tenants have issued.

**Tenant**

1. Open the invitation email and set a password at `/set-password`, then sign in at `/`.
2. Allow browser notifications when asked, to receive push alerts.
3. **Payments**: pick a due and pay it on Stripe Checkout; it shows as paid once Stripe confirms.
4. **Documents** and **Notifications**: read and download what the manager has sent.
5. **Amenities**: book a slot or request a membership, then wait for approval.
6. **Guest Entry**: add guests and a time window, and share the QR pass.
7. **Maintenance**: raise a request and follow its status.

**Guest or front desk**

1. Scan the guest's QR code. It opens `/guest/verify/<token>`, which shows whether the pass is
   valid now.

## Testing

There are no automated tests in the repo.

```bash
npm run lint       # ESLint
npm run build      # production build; catches build errors
```

The tenant payments page describes payments as Stripe test mode; use a Stripe test key and Stripe's
test cards when trying it.

## Deployment

**Front end (Vercel).** [`vercel.json`](vercel.json) rewrites every path to `index.html` so React
Router handles deep links. Set the `VITE_*` variables in the Vercel project; they are baked in at
build time.

**Edge functions (Supabase).**

```bash
supabase functions deploy invite-tenant
supabase functions deploy create-checkout-session
supabase functions deploy stripe-webhook --no-verify-jwt
supabase functions deploy send-push-notification   # verify_jwt = false is set in supabase/config.toml
supabase secrets set STRIPE_SECRET_KEY=... STRIPE_WEBHOOK_SECRET=... PUSH_WEBHOOK_SECRET=... \
  ONESIGNAL_APP_ID=... ONESIGNAL_APP_API_KEY=... SITE_URL=https://<your-domain>
```

`stripe-webhook` is called by Stripe, which sends no Supabase JWT, so deploy it without JWT
verification; it checks the Stripe signature itself. In Stripe, point a webhook endpoint at
`https://<project-ref>.supabase.co/functions/v1/stripe-webhook` for `checkout.session.completed`
and `checkout.session.expired`.

## Project structure

```
src/
  pages/
    Login/          Sign-in page with Tenant / Manager switch
    Auth/           Set password after a tenant invitation
    Guest/          Public guest pass verification
    Manager/        Dashboard, Tenants, Communication, Guests, Amenities, Complaints, Payments,
                    Recurring Bills, Profile
    Tenant/         Dashboard, Documents, Notifications, Guests, Amenities, Maintenance, Payments,
                    Profile
  components/       UI by area: amenities, documents, guests, layout, login, notifications,
                    profile, tenants, common
  services/         Supabase queries, edge function calls, OneSignal and Make.com integration
  redux/            Store and auth slice (session, profile, profile updates)
  routes/           AppRoutes.jsx — every route in the app
  hooks/            usePolling — background refresh
  theme/            Light / dark theme provider
public/             OneSignal service worker, theme pre-paint script, icons
supabase/
  config.toml       Disables JWT verification for send-push-notification
  functions/        invite-tenant, create-checkout-session, stripe-webhook, send-push-notification
index.html          Loads and initialises the OneSignal Web SDK
vercel.json         SPA rewrite for Vercel
```

## Ownership

Developed by **Deligence Technologies**. This is private and proprietary software. All rights
reserved; no licence is granted to use, copy or distribute it.
