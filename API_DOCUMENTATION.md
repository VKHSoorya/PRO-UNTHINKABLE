# API Documentation

The application exposes REST-style Next.js Route Handlers. The browser receives a signed, httpOnly `pro_session` cookie after login; callers do not pass customer IDs for customer-owned operations.

## Response contract

Success: `{ "success": true, "data": ... }`.

Failure: `{ "success": false, "error": { "message": "..." } }`.

## Authentication

`POST /api/auth/register` accepts `name`, `email`, optional `phone`, and `password` (minimum 8 characters). `POST /api/auth/login` accepts `email` and `password`. `POST /api/auth/logout` clears the cookie.

## Main endpoints

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/api/orders/calculate` | CUSTOMER, ADMIN | Validate addresses and return a quote without persisting an order |
| POST | `/api/orders` | CUSTOMER, ADMIN | Recalculate and persist an order plus pricing snapshot |
| GET | `/api/customer/orders` | CUSTOMER | Own order list |
| GET | `/api/customer/orders/{id}` | CUSTOMER | Own order, attempts, assignments, and timeline |
| POST | `/api/customer/orders/{id}/reschedule` | CUSTOMER | Future-date reschedule after FAILED |
| GET | `/api/admin/orders` | ADMIN | All orders and current assignments |
| POST | `/api/admin/orders/{id}/assign` | ADMIN | Manual/reassignment |
| POST | `/api/admin/orders/{id}/auto-assign` | ADMIN | Capacity and distance-aware assignment |
| PATCH | `/api/admin/orders/{id}/status` | ADMIN | Reason-required override |
| GET | `/api/agent/orders` | DELIVERY_AGENT | Assigned orders only |
| POST | `/api/agent/orders/{id}/status` | DELIVERY_AGENT | Transition-checked update; FAILED requires reason |
| GET | `/api/admin/agents` | ADMIN | All agents, configured zones, workload, and capacity |
| POST | `/api/admin/agents` | ADMIN | Create an agent account and profile |
| PATCH | `/api/admin/agents/{id}` | ADMIN | Edit agent account, zone, availability, capacity, or active status |
| GET/POST | `/api/admin/zones` | ADMIN | List/create zones with code, description, and service-area summary |
| GET/PATCH | `/api/admin/zones/{id}` | ADMIN | Inspect or edit a zone |
| GET | `/api/admin/customers` | ADMIN | List customer profiles and order counts |
| GET/PATCH | `/api/admin/customers/{id}` | ADMIN | Inspect/update customer account details |
| GET/POST | `/api/admin/service-areas` | ADMIN | List/create PIN/locality mappings |
| GET/PATCH/DELETE | `/api/admin/service-areas/{id}` | ADMIN | Inspect, edit, or deactivate a service area |
| GET/POST | `/api/admin/rate-cards` | ADMIN | List/create non-overlapping slabs |
| PATCH | `/api/admin/rate-cards/{id}` | ADMIN | Edit or activate/deactivate a slab |
| GET/POST | `/api/admin/cod-surcharges` | ADMIN | List/create COD configuration |
| PATCH | `/api/admin/cod-surcharges/{id}` | ADMIN | Edit or activate/deactivate COD configuration |
| GET | `/api/admin/orders/{id}` | ADMIN | Full operational order detail, history, attempts, and assignments |

## Quote example

```json
{
  "pickup": {"line1":"14 Market Road","postalCode":"560038"},
  "drop": {"line1":"7 Station Road","postalCode":"560034"},
  "lengthCm": 20, "breadthCm": 15, "heightCm": 10,
  "actualWeightKg": 1, "orderType":"B2C", "paymentType":"COD"
}
```

The result includes detected zones, zone relationship, actual/volumetric/billable weights, rate card, base and weight charges, COD surcharge, and total. Invalid input returns HTTP 400; unauthenticated requests return 401; forbidden roles return 403; business validation errors are returned in the consistent error envelope.
