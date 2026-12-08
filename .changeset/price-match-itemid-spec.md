---
"@viu/emporix-sdk": patch
---

fix(price): build price matches on the spec's itemId after the upstream rename

The Price spec now names the matched item `itemId`, as the API has always
returned it, and no longer declares `itemRef`. `PriceMatch` is now built on the
generated `itemId` type, which includes the localized `name`. The deprecated
`itemRef` mirror is still filled in, and a response row that carries only
`itemRef` still gets an `itemId`. `match` and `matchByContext` leave out items
without a price, so match results back to your items by `priceId` or
`itemId.id`.
