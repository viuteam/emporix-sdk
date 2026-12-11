# Orders

> Available since `@viu/emporix-sdk@<next minor>` and `@viu/emporix-sdk-react@<next minor>`.

## Concepts

- **Order** — a paid or pending shopping outcome with an `OrderStatus`: `CREATED`, `IN_CHECKOUT`, `CONFIRMED`, `SHIPPED`, `COMPLETED`, `DECLINED`.
- **Customer endpoints** (`/order-v2/{tenant}/orders/…`) — the storefront-user view. Customers can list/read their own orders, transition (e.g. `DECLINED` = cancel from `CREATED` or `CONFIRMED`).
- **Sales-order endpoints** (`/order-v2/{tenant}/salesorders/…`) — the merchant/service-account view. Backends patch status, mixins, and custom attributes after fulfilment.

## Status lifecycle

| Current status | Possible transitions |
| --- | --- |
| `IN_CHECKOUT` | `CREATED`, `DECLINED` |
| `CREATED` | `CONFIRMED`, `DECLINED` |
| `CONFIRMED` | `SHIPPED`, `COMPLETED`, `DECLINED` |
| `SHIPPED` | `COMPLETED` |
| `COMPLETED`, `DECLINED` | none (terminal) |

Since 2026-12-09 a `CONFIRMED` order offers `SHIPPED` whether or not it has shipment data, and a customer can decline it (before, only a `CREATED` one). The SDK does **not** validate transitions clientside. On `salesOrders.transition`, a status that is not an available transition answers `403`, and sending the current status changes nothing and answers `204`. To know beforehand, ask the server: `orders.listTransitions(orderId, auth)` returns the transitions the customer may trigger on that order — offer «Cancel» only when `DECLINED` is among them. From React, `useOrderTransitions(orderId)`; from Angular, `injectOrderTransitions(orderId)`. Both refresh after a cancel or transition.

## SDK

```ts
client.orders.listMine(auth, opts?)
client.orders.get(orderId, auth, opts?)
client.orders.listTransitions(orderId, auth, opts?) // → Transition[] the customer may trigger
client.orders.transition(orderId, status, auth, opts?)
client.orders.cancel(orderId, auth, opts?)       // alias: transition(DECLINED)

client.salesOrders.get(orderId, auth)
client.salesOrders.update(orderId, patch, auth, opts?) // → void: the PATCH answers 204, read back with get
```

### saas-token (opt-in)

Some tenants require a `saas-token` header alongside the customer Bearer. Pass it via `opts.saasToken`:

```ts
await client.orders.listMine(ctx, { saasToken: customerSession.saasToken });
```

`useCustomerSession()` exposes the active session's `saasToken`; pass it explicitly to the hook/SDK call when needed (no implicit reach into session state).

## React hooks

```ts
useMyOrders({ pageSize?, status?, legalEntityId?, saasToken? })
useMyOrdersInfinite({ pageSize?, status?, legalEntityId?, saasToken? })
useOrder(orderId, { saasToken? })

useCancelOrder()                    // mutate(orderId | { orderId, saasToken })
useOrderTransition()                // mutate({ orderId, status, comment?, saasToken? })
useReorder()                        // mutate({ orderId, saasToken? }) → { added, errors }

useSalesOrder(orderId, auth)        // disabled when auth is undefined
useUpdateSalesOrder()               // mutate({ orderId, patch, auth, recalculate? }) → void
```

### Active-company defaulting

`useMyOrders` and `useMyOrdersInfinite` read `legalEntityId` from `useActiveCompany()` when the option is undefined. Pass `legalEntityId: null` to disable the auto-default (see all orders regardless of context). Query keys include the effective id, so `setActiveCompany` invalidates the list automatically.

### Reorder partial-success

`useReorder` adds line-items to the active cart via `POST /cart/{tenant}/carts/{cartId}/itemsBatch` (Emporix batch endpoint, cap 200 items per request) — one call for up to 200 lines, consecutive calls of at most 200 for a larger order. Per-entry HTTP status (2xx = added, 4xx/5xx = failed) feeds the `{ added, errors }` mutation result, with each entry's index counted across all batches, as a single call would report it; partial failures do **not** throw. A batch that fails outright after an earlier one landed is reported in `errors` too, since the cart already holds the earlier lines; only a failure of the first batch throws. Surface both numbers in the UI. `injectOrderMutations().reorder` in `@viu/emporix-sdk-angular` batches the same way.

## SSR

`prefetchOrder(qc, client, orderId, authCtx, opts?)` writes the same cache key `useOrder(orderId)` reads. Mirrors `prefetchProduct` / `prefetchCart`.

## Out of scope (follow-ups)

- B2B shared-orders (other company members' orders) — Sub-Spec #2.
- Full `/salesorders` list + filter + bulk — Sub-Spec #3.
- Order split (vendor marketplace) — Sub-Spec #4.
- Returns and order events — separate Emporix services, separate specs.
