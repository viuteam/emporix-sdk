---
"@viu/emporix-sdk": patch
---

fix(sdk): keep the search queries array shorthand and document the 2026-12-09 order transitions

The 2026-12-09 Search Service spec types `queries` as a single query node only,
although the API still accepts an array of nodes as shorthand for an `or` group.
`SearchInput` and `SavedSearchInput` keep accepting both, so existing
`client.search.search(type, { index, queries: [...] })` calls still compile. The
examples now use the single-node form (`{ or: [...] }` for several queries), and
`boost` is documented as allowed only on a single query.

Order Service: a `CONFIRMED` order now offers `SHIPPED`, `COMPLETED` and
`DECLINED` whether or not it has shipment data, and a customer can cancel it
with `orders.cancel` (before, only a `CREATED` order). `salesOrders.transition`
answers `204` without a change when the current status is sent, and `403` for a
status that is not an available transition. JSDoc and `docs/orders.md` carry the
full transition table.
