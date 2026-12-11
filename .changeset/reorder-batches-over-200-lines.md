---
"@viu/emporix-sdk-react": patch
"@viu/emporix-sdk-angular": patch
---

fix(cart): split reorders over 200 lines into batches the cart accepts

`useReorder` and `injectOrderMutations().reorder` used to send every re-addable
line of an order in one `POST /carts/{id}/itemsBatch` call. The endpoint takes
at most 200 items per request, so reordering a larger order was refused with a
400 and nothing was added. Both now send consecutive batches of at most 200.
A rejected entry's error carries its index counted across all batches rather than
within its batch, and a batch that fails outright after an earlier one landed
is reported in `errors` instead of thrown, so `added` and the cart refresh are
not lost. A failure of the first batch still throws, as before.
