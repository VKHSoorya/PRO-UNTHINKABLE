# Database schema

PostgreSQL is accessed through Prisma. Important records are relational; event history is not compressed into a mutable JSON field.

## Models

| Model | Purpose |
| --- | --- |
| `User` | Credentials, contact details, role, and active flag |
| `CustomerProfile` | Customer-specific account/company relation |
| `DeliveryAgentProfile` | Agent code, admin-managed availability, capacity, optional assignment coordinates, and configured zone |
| `AdminProfile` | Explicit admin role extension |
| `Zone` | Configurable delivery region with unique admin-managed name and code |
| `ServiceArea` | PIN/locality/city/state/coordinate mapping to a zone |
| `RateCard` | Effective B2B/B2C + intra/inter weight slab and charges |
| `CodSurcharge` | Active order-type COD flat/percentage rule |
| `Address` | Normalized pickup/drop address record |
| `Order` | Current shipment state, package data, route and ownership |
| `OrderPricingSnapshot` | Immutable-at-order-time pricing explanation |
| `OrderTrackingEvent` | Append-only status/audit timeline |
| `DeliveryAssignment` | Assignment history with close/reassignment timestamp and method |
| `DeliveryAttempt` | Each delivery attempt, failure reason, date, and outcome |
| `Notification` | Email/SMS event delivery status and provider error |

## Relationships and keys

`User` has one profile for its role. A `CustomerProfile` owns many `Order` rows. Each order references two `Address` rows and two `Zone` rows, one pricing snapshot, many events, assignments, attempts, and notifications. An active assignment references one agent; its `unassignedAt` distinguishes history from current work. Events reference the actor optionally so a deleted user does not delete history.

Primary keys are Prisma CUIDs. Unique keys exist on user email, agent code, zone name, order tracking number, one customer profile per user, and one pricing snapshot per order. Weight selection is supported by a composite index on rate-card order type, relationship, active, and minimum weight. Orders are indexed by customer/date and status/zone; events by order/date; assignments by order/open-state and agent/open-state.

## Enums

`Role`: CUSTOMER, DELIVERY_AGENT, ADMIN. `Availability`: AVAILABLE, BUSY, OFFLINE. `OrderType`: B2B/B2C. `PaymentType`: PREPAID/COD. `ZoneRelationship`: INTRA_ZONE/INTER_ZONE. `OrderStatus`: CREATED, CONFIRMED, ASSIGNED, PICKED_UP, IN_TRANSIT, OUT_FOR_DELIVERY, DELIVERED, FAILED, RESCHEDULED, CANCELLED. `AssignmentMethod`: MANUAL, AUTO, RESCHEDULE. `AttemptStatus`: PENDING, FAILED, DELIVERED. Notification enums model channel, provider result, and business event.

## Immutable history and snapshots

Every status change inserts an `OrderTrackingEvent` with previous/new state, actor, role, note, override marker/reason, metadata, and timestamp. Normal services never update or delete events. Pricing is copied to `OrderPricingSnapshot` on confirmation, including the zone names, weights, rate-card label, base, weight, COD, and total charges.

## Attempts and assignments

An order can have many attempts, uniquely numbered per order. A failed attempt remains failed when a future attempt is created. Assignments are also append-only in practice: reassignment closes the previous row and inserts a new row, preserving how and when dispatch decisions happened.

## ER diagram

```mermaid
erDiagram
  USER ||--o| CUSTOMER_PROFILE : has
  USER ||--o| DELIVERY_AGENT_PROFILE : has
  CUSTOMER_PROFILE ||--o{ ORDER : owns
  ORDER ||--o| ORDER_PRICING_SNAPSHOT : snapshots
  ORDER ||--o{ ORDER_TRACKING_EVENT : records
  ORDER ||--o{ DELIVERY_ASSIGNMENT : dispatches
  ORDER ||--o{ DELIVERY_ATTEMPT : attempts
  DELIVERY_AGENT_PROFILE ||--o{ DELIVERY_ASSIGNMENT : receives
  ZONE ||--o{ SERVICE_AREA : contains
  ZONE ||--o{ ORDER : pickup_or_drop
  ORDER }o--|| ADDRESS : pickup
  ORDER }o--|| ADDRESS : drop
```
