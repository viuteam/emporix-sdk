---
"@viu/emporix-sdk": major
---

feat(sdk): remove the legacy reindex endpoints — removed upstream

**Breaking: `client.indexing.reindex()`, the `ReindexInput` type and
`client.ragIndexer.reindex()` are gone.**

Emporix removed `POST /indexing/{tenant}/reindex` and
`POST /ai-rag-indexer/{tenant}/{type}/reindex` on 2026-12-02
([emporix/api-references#682](https://github.com/emporix/api-references/pull/682)),
after the removal date of 2026-12-01 that their deprecation announced. Both
methods carried `@deprecated` with that date in this SDK since 2026-06-18.
Keeping them would ship calls that only answer 404.

Migrate to the reindex jobs, which also return a job you can poll:

```ts
// before
await client.indexing.reindex({ provider: "ALGOLIA" });
await client.ragIndexer.reindex();

// after
const job = await client.indexing.createReindexJob({ entityType: "PRODUCT", rag: true });
```

The removal also unblocks the daily spec sync, which failed from 2026-12-03 on
because the regenerated types no longer export the `Reindex` schema.
