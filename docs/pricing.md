# Pricing

`client.prices.matchByContext(input, auth?)` resolves prices for `input.items`
against the session context (currency/site/country bound to the token).

## Large carts — chunking

The Emporix `match-prices-by-context` endpoint handles only a limited number of
items per request (in production, > ~50 items per request leads to 4xx errors,
timeouts, or partial responses). Use `matchByContextChunked` so the SDK splits
the request for you — the recommended (and default) `chunkSize` is 50.

```ts
const prices = await client.prices.matchByContextChunked(
  { items },                         // any number of items
  { chunkSize: 50, concurrency: 4 }, // defaults shown
);
```

By default, if a chunk fails the others are still returned and `onChunkError`
is invoked for the failed chunk:

```ts
await client.prices.matchByContextChunked(input, {
  onChunkError: (err, chunkIndex) => report(err, chunkIndex),
});
```

Pass `throwOnAnyChunkError: true` to reject on the first failed chunk instead.

**Result order is not guaranteed** across chunks — match entries back to your
items by `priceId` / `itemId.id`, never by position. Items without a matching
price are left out of the response, so a missing entry means "no price", not a
failed request. (`itemRef` is a deprecated mirror of `itemId`, kept for older
code.)

## Reading prices — who sees `restrictions`

`prices.list` and `prices.get` return `restrictions.principals` and
`restrictions.priceListId` only to a token with `price.price_read` or
`price.price_manage` (Emporix changelog, 2026-12-15, flagged as a major
change). A vendor-scoped token (`price.price_read_by_vendor` /
`price.price_manage_by_vendor`) gets them only when it sends the vendor's ID in
the `vendor-id` header — pass `vendorId`:

```ts
import { auth } from "@viu/emporix-sdk";

const prices = await client.prices.list(
  { pageSize: 50 },
  { vendorId: "vendor-1" },
  auth.raw(vendorToken),
);
const price = await client.prices.get("price-id", { vendorId: "vendor-1" }, auth.raw(vendorToken));
```

Every other caller sees only `siteCodes` and `validity`. **A missing
`principals` does not mean the price is valid for everyone** — never treat it
as "no restriction". The two-argument calls `list(query, auth)` and
`get(id, auth)` keep working unchanged. The `vendor-id` header is described in
the spec's prose only; it is unverified against a live tenant.

## Price models

A price model's `name` and `description` are maps of translations, which the
Price service accepts only with `Content-Language: *`. `prices.models.create`
and `prices.models.upsert` take no options argument, so set
`contentLanguage: "*"` on the client — see
[Localized writes](products.md#localized-writes).

## React

```tsx
import { useMatchPricesChunked } from "@viu/emporix-sdk-react";

const { data: prices } = useMatchPricesChunked({ items }, { chunkSize: 50 });
```

The existing `useMatchPrices` is unchanged; use it for small carts that fit a
single request.
