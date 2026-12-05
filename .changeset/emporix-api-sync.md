---
"@viu/emporix-sdk": patch
---

chore(sdk): sync generated types with upstream Emporix API specs

Updated services: cart, order-v2. Type corrections from upstream: `taxAggregate.lines` on the cart and order `calculatedPrice` is now typed as an array of tax lines (it was wrongly typed as a single object), and `CartCommandResult.data` no longer includes `null` — it is an object, an array, or absent for a 204. Code that read `taxAggregate.lines.taxValue` directly must now iterate the array.
