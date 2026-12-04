---
"@viu/emporix-sdk": minor
---

feat(sdk): add quotes.send for the 2026-12-04 quote spec

`client.quotes.send(quoteId, auth)` wraps the new `POST /quote/{tenant}/quotes/{quoteId}/send`: it emails a quote in `IN_PROGRESS`, with its PDF, to the quote's customer without changing the quote. It needs the employee `quote.quote_manage` scope; a customer token gets `403`, a quote in any other status `400`.

The same sync makes incomplete quotes reachable through the existing type aliases: items without a price (`priceStatus: "MISSING"`, `incompletePricing: true`), quotes without addresses when `legalEntityId` is set, the `errorCode` values `QUOTE_ITEMS_WITHOUT_PRICE` / `QUOTE_ADDRESS_MISSING` / `QUOTE_ITEMS_WITHOUT_TAX_CLASS`, and `itemId` on quote items in the read shape. Brand, catalog and label types gain `mixins`; `docs/quote.md` and `docs/emporix-upstream-changelog.md` describe the behaviour.
