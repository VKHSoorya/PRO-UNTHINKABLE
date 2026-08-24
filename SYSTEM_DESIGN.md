# System design

## 1. Rate calculation engine

`src/lib/services/rate-calculator.ts` is the single pricing boundary used by both quote and order-confirmation APIs. It calculates volumetric weight as `L × B × H / 5000`, chooses the maximum of actual and volumetric weight, and derives `INTRA_ZONE` or `INTER_ZONE` from detected zone IDs. Active, effective `RateCard` rows are selected by order type, relationship, and weight interval. Base and per-kilogram charges are added, then an active order-type-specific COD rule contributes flat plus percentage surcharge for COD only. The resulting `Quote` includes every intermediate value. Confirmation recalculates on the server and copies the result to a relational `OrderPricingSnapshot`, so later rate changes cannot rewrite history.

## 2. Zone detection approach

`zone-detector.ts` reads active `ServiceArea` rows joined to active `Zone` rows. Matching is deterministic: exact postal code first, then normalized locality, then city/state, then nearest configured coordinates when both input and area coordinates exist. If none matches, it raises a clear validation error instead of guessing. Therefore zone names are never embedded in business logic; admins can add mappings from the configuration API/UI. Address coordinates may be supplied by a future geocoding adapter, while local demos use PIN mappings and seeded coordinates.

## 3. Auto-assignment logic

`agent-assignment.ts` filters out inactive users, non-AVAILABLE agents, and profiles whose open assignment count has reached capacity. The scoring order is geographic distance when pickup and agent coordinates are available, then active workload; without coordinates, an exact pickup-zone match is treated as distance zero and other agents as fallback. Haversine distance provides a standard spherical distance. The service returns `null` when there is no eligible agent, preserving an explicit unassigned state. Every assignment closes the current row and creates a new `DeliveryAssignment` with `AUTO`, `MANUAL`, or `RESCHEDULE` method, plus a tracking event.

## 4. Failed delivery handling

The status service owns the explicit lifecycle map. Agents may only update orders assigned to them and cannot skip transitions. `OUT_FOR_DELIVERY → FAILED` requires a reason, changes the current order and attempt inside a transaction, appends actor-attributed immutable history, and triggers non-blocking notification providers. Customers can request a future date only from `FAILED`. Rescheduling closes the current assignment, creates the next `DeliveryAttempt`, appends `FAILED → RESCHEDULED`, and calls auto-assignment with `RESCHEDULE` method. Previous attempts, assignments, and tracking events remain intact for customer and admin audit views. Admin overrides require a reason and are marked in the same append-only event model.
