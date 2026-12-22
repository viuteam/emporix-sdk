# Quote Service

Bindings for the Emporix **Quote Service** (`/quote/{tenant}/…`): B2B quotes
(CRUD, PDF, send to customer, history) and quote reasons.

> **Auth is required on every method.** Quotes are customer-owned and never
> accept an anonymous context, so — unlike most SDK services — the trailing
> `auth` argument has **no default**. Pass:
> - `auth.customer(token)` — a logged-in customer acting on their **own** quotes
>   (`quote.quote_read_own` / `quote.quote_manage_own`);
> - `auth.service()` (or an admin token) — for `quote.quote_manage`-scoped
>   operations: `delete`, and every quote-reason mutation.
>
> There is no ambient customer token in the SDK core; supply it per call. (A
> future React binding could auto-resolve the stored customer token.)

## Quotes — `client.quotes`

```ts
import { auth } from "@viu/emporix-sdk";

const token = /* the customer's bearer token */;

// list (paginated; optional q / sort). Pass {} for no filter.
const page = await client.quotes.list({ q: "state:OPEN", sort: "createdAt:desc" }, auth.customer(token));
for (const q of page.items) console.log(q.id, q.businessModel);

// create — from scratch or from a cart
const { id } = await client.quotes.create(
  { customerId: "cust-1" /* … QuoteCreateRequest | QuoteCreateFromCartRequest */ },
  auth.customer(token),
);

// get one
const quote = await client.quotes.get(id!, auth.customer(token));

// update — the upstream JSON-Patch-style op array (204, resolves void)
await client.quotes.update(
  id!,
  [{ op: "REPLACE", path: "/status", value: { value: "ACCEPTED" } }],
  auth.customer(token),
);

// change history
const history = await client.quotes.history(id!, auth.customer(token));

// delete — needs the admin quote_manage scope
await client.quotes.delete(id!, auth.service());
```

### PDF

`generatePdf` returns the raw PDF bytes as a `Blob` (it uses the raw-response
path; a non-2xx throws the usual typed `EmporixError`).

```ts
const pdf = await client.quotes.generatePdf(id!, auth.customer(token)); // Blob
```

### Sending a quote to the customer

`send` emails the quote, with its PDF attached, to the quote's customer
(`POST /quotes/{id}/send`, 204 → `void`). It exists for quotes an employee is
still completing: a quote in `IN_PROGRESS` can be sent even with items without a
price or without addresses, before it can move to `OPEN`. The quote itself is not
changed.

```ts
await client.quotes.send(id!, auth.service()); // needs quote.quote_manage
```

| Situation | Result |
|---|---|
| Quote not in `IN_PROGRESS` | `400` |
| Customer token | `403` — employee-only (`quote.quote_manage`) |
| PDF generation fails | no email, but the call still resolved — `204` means accepted, not delivered |

Not yet verified against a live tenant.

### Incomplete quotes (since the 2026-12-04 spec)

Employees can build a quote step by step. The types picked this up with the
sync; the behaviour is what to watch for:

- **Items without a price.** `price` may be omitted on create and on an
  `ADD /items` op. Such an item reads back with `priceStatus: "MISSING"` and
  `price` absent or `null`; the quote has `incompletePricing: true`, and its
  totals include only priced items. A hand-entered price omits `priceId`, sets
  `type: "EXTERNAL"` and sends `totalNetValue`; `tax` is optional there but
  `taxClass` must not be blank. A catalog price (with `priceId`) still needs
  `tax`.
- **Adding the first price** to such an item is a `REPLACE` on
  `/items/{itemId}` with a price. `/items/{itemId}/price` only changes
  `totalNetValue` of an existing price and answers `400` for an item without one.
- **No addresses.** With `legalEntityId`, `billingAddressId` and
  `shippingAddressId` may be omitted (send both or neither). The quote is then
  net only: `grossValue` / `taxValue` are absent from `totalPrice` and
  `subtotalPrice`, and `billingAddress` / `shippingAddress` read back absent or
  `null`.
- **Completeness check.** Moving to `OPEN` or `ACCEPTED`, or a change that would
  leave an `OPEN` quote incomplete, fails with `400` and an `errorCode` on the
  error body: `QUOTE_ITEMS_WITHOUT_PRICE`, `QUOTE_ADDRESS_MISSING` or
  `QUOTE_ITEMS_WITHOUT_TAX_CLASS`. Read it from `EmporixError.body`.
- **External prices need a scope.** Any create or update touching an `EXTERNAL`
  price needs `quote.quote_manage_external_prices` or
  `cart.cart_manage_external_prices`; without one, `403`.
- **Item id field.** Quote items in the read shape expose `itemId` (the spec
  previously documented `id`). Use `itemId` in `/items/{itemId}` patch paths.

### Update paths are plain strings (since the 2026-12-21 spec)

`QuoteUpdate[number]["path"]` used to be a union of literal templates such as
`"/items/{itemId}/price"`, so a path with a real item id did not typecheck
without a cast. The spec now types it as `string` and lists the accepted forms
in its description, so `` `/items/${itemId}/price` `` compiles as is. The SDK
does not validate the path; a path the service does not know answers `400`.

The `op` values follow the spec (`ADD`, `REMOVE`, `REPLACE`). Unlike the
Approval Service, the uppercase form has not been measured against a live
tenant for quotes.

### Messages on a quote in progress (since the 2026-12-21 spec)

While a quote is `IN_PROGRESS` it waits for the merchant, and the customer can
no longer change its status — not even to the same status. The way to answer
the merchant is a message:

```ts
await client.quotes.update(
  id!,
  [{ op: "ADD", path: "/message", value: { value: "Could you deliver before Friday?" } }],
  auth.customer(token),
);
```

| Situation | Result |
|---|---|
| `ADD /message` on a quote not in `IN_PROGRESS` | `400` |
| `ADD /message` together with any other op | `400` — it must be the only op of the request |
| Blank message or more than 500 characters | `400` |
| Customer changes the status of an `IN_PROGRESS` quote | `400` with `errorCode: "QUOTE_NOT_OPEN_FOR_CUSTOMER"` on `EmporixError.body` |
| Customer sends `REPLACE /comment` | `403` — replacing the comment is employee-only |

Customers can change the status only while the quote is `OPEN`. Both customers
and employees can add messages.

A message does not appear on the quote itself. `history` returns it as an entry
with `op: "ADD"`, `path: "/comment"` and the text in
`newValue.employeeComment` — the property is named that way for customer
messages too; read the entry's `userType` (`CUSTOMER` or `EMPLOYEE`) to tell
who wrote it. `userFirstName` / `userLastName` can be empty when the author is
a customer other than the quote's owner whose name could not be retrieved.

```ts
const messages = (await client.quotes.history(id!, auth.customer(token))).filter(
  (entry) => entry.op === "ADD" && entry.path === "/comment",
);
```

Not verified against a live tenant.

## Quote reasons — `client.quotes.reasons`

Configuration data. Reads accept a customer or admin token; `create` / `update`
/ `delete` need the admin `quote_manage` scope.

```ts
const reasons = await client.quotes.reasons.list({}, auth.service());

const { id: reasonId } = await client.quotes.reasons.create(
  { type: "DECLINE", code: "OUT_OF_STOCK", message: { en: "Out of stock" } },
  auth.service(),
);

// update requires metadata.version (optimistic locking); 204 → void
await client.quotes.reasons.update(
  reasonId!,
  { type: "DECLINE", code: "OUT_OF_STOCK", message: { en: "Sold out" }, metadata: { version: 0 } },
  auth.service(),
);

await client.quotes.reasons.delete(reasonId!, auth.service());
```
