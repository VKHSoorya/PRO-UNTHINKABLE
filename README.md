# Pro Unthinkable — Last-mile delivery tracker

Pro Unthinkable is a production-style logistics workspace for quoting, booking, dispatching, tracking, and rescheduling last-mile deliveries. It combines a customer portal, an admin control tower, and a delivery-agent workspace in one Next.js application.

## Features

Customers register and log in, calculate a transparent quote, confirm an order, inspect their own shipment list, follow an immutable timeline, and request a new attempt after a failed delivery. Customer contact details come from the authenticated profile.

Admins see operational metrics, all orders, unassigned work, agent capacity, configuration, manual assignment, auto-assignment, and reason-required status overrides. Zones, service areas, rate cards, and COD rules are database records.

Agents see only their current assignments, move orders through allowed transitions, and report a failed attempt with a required reason. Admins manage agent availability, zones, capacity, and active status.

Email and SMS are service abstractions. Resend and Twilio are used when configured; otherwise development providers log safely without breaking order updates. Geocoding is represented by configured address coordinates and a database-backed fallback detector.

## Technology

- Next.js App Router, TypeScript, and Route Handlers for a single deployable full-stack application.
- Tailwind CSS and Lucide for the responsive logistics UI. Components follow shadcn-style composable primitives without requiring a generated component registry.
- PostgreSQL and Prisma for relational data, transactions, indexes, immutable history, pricing snapshots, attempts, and assignments.
- Zod for request validation; bcryptjs plus signed JWT httpOnly cookies for secure role-based sessions.
- Vitest for isolated tests around the pricing, zone, assignment, and lifecycle rules.

## Architecture

Pages under `src/app` render role-specific workspaces. Browser actions call `/api/*` route handlers. Handlers authenticate with `src/lib/auth/session.ts`, validate with Zod, and delegate business rules to `src/lib/services`. Prisma is the only database access layer. Notification and geocoding providers are selected by environment variables/credential presence.

## Prerequisites

Node.js 20+ (Node 22 is also suitable), npm, and PostgreSQL 14+ or a hosted PostgreSQL database. Copy `.env.example` to `.env` and set `DATABASE_URL` and a long `AUTH_SECRET`.

## Installation and local setup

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

If you do not want migration files during an initial demo, `npm run db:push` applies the schema directly. The application is at http://localhost:3000, API docs at http://localhost:3000/api-docs, and Prisma Studio at `npx prisma studio`.

## Environment variables

| Variable | Required? | Purpose/fallback |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes outside a throwaway demo | Signs the session cookie; use 32+ random characters |
| `RESEND_API_KEY` | Optional locally | Enables Resend email; absent means mock email logs |
| `EMAIL_FROM` | Optional locally | Verified Resend sender in production |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | Optional locally | Enables Twilio SMS; absent means mock SMS logs |
| `GEOCODING_PROVIDER`, `GEOCODING_API_KEY` | Optional | Set provider to `opencage` with a key for address-to-coordinate lookup; database coordinates/PIN mapping are the local fallback |
| `NODE_ENV` | Set by Next.js | `development` keeps provider fallbacks enabled |

Do not commit `.env` or provider secrets.

## Demo credentials

The seed script intentionally creates local-only demo users. All demo accounts use `Demo@12345`.

- Admin: `admin@pro-unthinkable.local`
- Customer: `customer@pro-unthinkable.local`
- Agents: `meera@pro-unthinkable.local`, `arjun@pro-unthinkable.local`, `nisha@pro-unthinkable.local`, `kabir@pro-unthinkable.local`, `devika@pro-unthinkable.local`

Change these passwords before any shared deployment.

## Role-based test guide

As the customer, log in, open “New delivery,” use PINs such as `560038` and `560034`, calculate, inspect the breakdown, confirm, and follow the timeline. Seeded orders demonstrate delivered, in-transit, failed, rescheduled, and unassigned states.

As the admin, open the control tower, search the dispatch queue, auto-assign an unassigned order, inspect agent capacity, go to configuration, add a zone, and use Orders management to perform an override with a reason.

As an agent, log in with an agent account, open an assigned order, progress it through the lifecycle, or report failure with a reason. Agents cannot access arbitrary orders. Admins use Manage agents to maintain zone, availability, capacity, and account status.

## Pricing logic

`volumetricWeight = length × breadth × height / 5000`; dimensions are centimeters and weight is kilograms. `billableWeight = max(actualWeight, volumetricWeight)`. The engine identifies pickup/drop zones, selects the active order-type/relationship slab containing billable weight, applies base plus per-kilogram charge, then adds a database-configured COD flat amount and percentage when payment is COD. The exact values are copied to `OrderPricingSnapshot`.

## Auto-assignment logic

The engine excludes inactive users, non-AVAILABLE agents, and agents at capacity. It prefers an agent currently in the pickup zone, then uses Haversine distance when pickup and agent coordinates are available, and finally active workload as a tie-breaker. Without coordinates it falls back to the zone preference and workload. It returns no assignment when no eligible candidate exists.

## Failed delivery and reschedule

An agent can move `OUT_FOR_DELIVERY` to `FAILED` only with a failure reason. The order event, attempt failure, and notification are recorded. A customer selects a future date; the active assignment is closed, a new `DeliveryAttempt` and `RESCHEDULED` event are created, and the system starts a fresh auto-assignment. Tracking events are append-only.

## Deployment

Deploy the Next.js app to Vercel and PostgreSQL to Neon or Supabase. Set production environment variables, run `npx prisma migrate deploy`, run the seed only for a demonstration environment, and configure a verified Resend sender/Twilio number for real messaging. For higher-volume production, move provider calls to a queue/worker while retaining the same service interfaces.

## Troubleshooting

- Database connection error: check PostgreSQL is running and `DATABASE_URL` includes the correct database and URL encoding.
- Prisma errors: run `npx prisma generate`, then `npx prisma migrate dev` or `npm run db:push`.
- Missing zones/no quote: use a seeded PIN or add a matching ServiceArea from the admin configuration page.
- Email/SMS logs instead of delivery: provider credentials are intentionally absent; configure them to send real messages.
- Seed error: use an empty development database or remove the old development schema before rerunning.
- Login redirect: verify cookies are allowed for localhost and `AUTH_SECRET` is stable between requests.

See [INFRASTRUCTURE_GUIDE.md](./INFRASTRUCTURE_GUIDE.md), [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md), [SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md), and [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

## Project structure

```text
prisma/                 Prisma schema, migrations, and demo seed
src/app/                Next.js pages and protected REST route handlers
src/components/         Customer, admin, agent, shared, and UI components
src/lib/auth/            Signed session-cookie authentication helpers
src/lib/services/        Rate, zone, assignment, status, notification logic
src/lib/providers/       Email, SMS, and geocoding provider adapters
tests/unit/              Existing unit tests for core business rules
```

## Application flow

The customer submits structured pickup and drop addresses. The server detects both zones, calculates volumetric and billable weight, selects the database rate slab, adds COD handling when applicable, and returns a quote. Confirmation recalculates the quote and stores the order with a pricing snapshot. Admins assign an eligible agent manually or automatically. The assigned agent advances the parcel, while every status change is appended to the tracking timeline. A failed attempt stores its reason and allows the customer to request a future delivery date and fresh assignment.

## Order status lifecycle

The implemented statuses are `CREATED`, `CONFIRMED`, `ASSIGNED`, `PICKED_UP`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED`, `RESCHEDULED`, and `CANCELLED`. Agents only receive valid next actions for their assigned order. Admin overrides require a reason and remain in immutable history.

## API overview

Authentication uses `/api/auth/register`, `/api/auth/login`, and `/api/auth/logout`. Customer quoting and ordering use `/api/orders/calculate` and `/api/orders`; customer tracking and rescheduling use `/api/customer/orders/*`. Admin operations are under `/api/admin/orders`, `/api/admin/agents`, `/api/admin/zones`, `/api/admin/service-areas`, and `/api/admin/rate-cards`. Agents use `/api/agent/orders` and `/api/agent/orders/[id]/status`. See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for roles and details.

## Submission notes

`.env` and other local environment files are intentionally excluded by `.gitignore`. Before running the project, create a local `.env` from `.env.example` and provide your own database and authentication values. The seeded accounts and password are synthetic development-only credentials; change them before any shared or deployed environment.
