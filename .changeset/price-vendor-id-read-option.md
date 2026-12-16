---
"@viu/emporix-sdk": minor
---

feat(price): add a vendorId read option to prices.list and prices.get

Emporix now returns `restrictions.principals` and `restrictions.priceListId`
only to tokens with `price.price_read` / `price.price_manage`, or to
vendor-scoped tokens that send a non-empty `vendor-id` header. `prices.list`
and `prices.get` accept a new `PriceReadOptions` (`{ vendorId }`) as their
second-to-last argument, sent as that header: `list(query, { vendorId }, auth)`,
`get(id, { vendorId }, auth)`. The existing `list(query, auth)` and
`get(id, auth)` calls are unchanged. A missing `principals` no longer means
the price is unrestricted.

JSDoc on `customers.signup`, `customers.update`, `customers.addresses` and
`customerAdmin.createCustomer` now documents the new read-only mixin
property rules and that `contactEmail` cannot be removed once set.
