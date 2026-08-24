# Infrastructure guide

This guide explains the project as if you are opening it for the first time.

## 1. Big picture

```text
Browser (customer/admin/agent)
          |
          v
Next.js App Router + Tailwind UI
          |
          v
Route Handlers (/api) -> Auth + Zod -> Business services
          |
          v
       Prisma ORM
          |
          v
      PostgreSQL

Business services can call:
  Resend (email)     Twilio (SMS)      Geocoding provider
       |                  |                   |
       +---- configured provider or safe mock/logging fallback ----+
```

The browser never talks to PostgreSQL. It sends HTTP requests to the Next.js server, where roles and ownership are checked.

## 2. Folder-by-folder

- `src/app`: pages and API Route Handlers. Parenthesized folders group public/auth pages without changing URLs.
- `src/components`: responsive UI. `customer`, `admin`, and `agent` contain real dashboard interactions; `shared` contains navigation and auth.
- `src/lib/auth`: signed session cookie and role guards.
- `src/lib/services`: the domain layer. Rate calculation, zone detection, assignment, status transitions, orders, and notifications live here.
- `src/lib/providers`: Resend/Twilio/mock adapters. Swap a provider without rewriting order code.
- `src/lib/db`: one Prisma client instance.
- `prisma/schema.prisma`: normalized tables and enums; `prisma/seed.ts`: local demo data.
- `tests/unit`: business-rule tests that do not require a live database.

## 3. Quote request flow

```text
Customer clicks Calculate Charge
        ↓
Browser POST /api/orders/calculate
        ↓
Route validates body with Zod and checks session
        ↓
Zone detector: PIN → locality → city/state → coordinates
        ↓
Rate calculator finds active slab and applies volumetric billing/COD
        ↓
JSON quote returns to browser
        ↓
Quote card shows zones, weights, charges, and total
```

## 4. Order confirmation flow

The confirm button sends the same order details back to the server. The server recalculates rather than trusting a browser total. A transaction creates two relational `Address` rows, the `Order`, its `OrderPricingSnapshot`, first `DeliveryAttempt`, and `CREATED` `OrderTrackingEvent`. A notification is attempted after the transaction and cannot roll back the order.

## 5. Agent assignment flow

Auto-assignment loads active/available agents and counts open assignments. Full coordinates are compared with Haversine distance; otherwise current-zone match is preferred. Capacity and availability are hard filters. Assignment history is never overwritten: a current assignment is closed with `unassignedAt`, then a new row is inserted. Manual assignment uses the same service with `MANUAL` method.

## 6. Status update flow

An agent request must point to an active assignment. The status service checks the explicit transition map, updates the current order, and inserts a new tracking event with actor and role in one transaction. Admins can override any state only with a reason; the event gets `override=true`. No normal operation edits or deletes old events.

## 7. Failed delivery and reschedule

`OUT_FOR_DELIVERY → FAILED` requires a reason. The active attempt becomes `FAILED`, the failure is kept as a row, a customer notification is attempted, and the UI exposes reschedule. A future date creates another attempt, closes any active assignment, appends `FAILED → RESCHEDULED`, then requests a new auto-assignment. Previous attempts remain queryable.

## 8. Environment variables

`DATABASE_URL` is the PostgreSQL address and is required. `AUTH_SECRET` signs cookies and is required outside a disposable demo. `RESEND_API_KEY` and `EMAIL_FROM` enable real email; without them the mock provider logs. The three `TWILIO_*` variables enable SMS; without all three the mock provider logs. Set `GEOCODING_PROVIDER=opencage` and add `GEOCODING_API_KEY` to enable the OpenCage adapter; otherwise the mock geocoder returns no coordinates and local zone detection works from configured service areas and optional coordinates. Never commit `.env`.

## 9. Local development architecture

Your computer runs Node.js/Next.js on port 3000 and PostgreSQL on its database port. Prisma reads the database URL, generates a typed client, and executes SQL. No external service is needed for a demo because email and SMS have safe fallbacks. Admins configure agent availability and zones from Manage agents; the agent dashboard only handles assigned parcel statuses.

## 10. Production architecture

Use Vercel for the Next.js app and Neon/Supabase for PostgreSQL. Add environment variables in the hosting dashboard, use `prisma migrate deploy`, and use verified Resend/Twilio credentials. A queue can later move notifications off the request path; the current provider interfaces keep that change localized.

## 11. Run everything

```bash
cd pro-unthinkable
npm install
cp .env.example .env
# edit DATABASE_URL and AUTH_SECRET
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. Use `npm run db:studio` in another terminal to inspect tables.

## 12. Inspect the database

Prisma Studio presents models and relations in a browser. Check `OrderTrackingEvent` and `OrderPricingSnapshot` when reviewing auditability. Do not manually delete history in a shared environment.

## 13. Debugging checklist

For an API error, open browser DevTools → Network and inspect the JSON `error.message`. For database errors, check the terminal and then test `npx prisma db push`/`npx prisma generate`. For auth errors, confirm the login response sets a cookie and that `AUTH_SECRET` has not changed. For missing configuration, use the admin settings page and seeded PINs. Mock provider messages appear in the Next.js server terminal.
