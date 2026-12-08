---
"@viu/emporix-sdk": minor
---

chore(sdk): sync generated types with upstream Emporix API specs

Updated services: approval-service,cart,customer-management,customer-segment,customer-service,iam,order-v2,payment,price,quote,returns,shopping-list

Segment item assignments accept and return `mode` (`INCLUDE` / `EXCLUDE`), so a product can be excluded from a segment. The segment match body now uses `siteCode` instead of `site`. Shopping-list `metadata.createdAt` / `modifiedAt` are typed as ISO 8601 strings. Price match rows type `metadata.version` as a number.
