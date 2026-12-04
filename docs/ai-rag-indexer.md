# AI RAG Indexer

Bindings for the Emporix **AI RAG Indexer** (`/ai-rag-indexer/{tenant}/{type}`),
which maintains the vector index backing AI/RAG features. Exposed as
`client.ragIndexer`. Read only: discover the embedded / filterable fields.

> **Server-side only.** Reads require the backend `ai.agent_read` scope, served
> by the **service (clientCredentials) token**. Never call these from a browser —
> the admin token must not be exposed. Use them in Node, Next.js route handlers /
> server actions, or other trusted backends.

## Scope & quirks

- **Only `PRODUCT`** is supported today, so the `type` argument defaults to
  `"PRODUCT"` and is normally omitted.
- **Rebuilding the RAG index** goes through the Indexing Service:
  `client.indexing.createReindexJob({ entityType: "PRODUCT", rag: true })`,
  which returns a job you can poll (see [indexing.md](./indexing.md#reindex-jobs)).
  The legacy `ragIndexer.reindex()` is gone: upstream removed
  `POST /ai-rag-indexer/{tenant}/{type}/reindex` on 2026-12-02.
- The set of embedded fields is configured in the **AI Service**, not here. This
  binding only *reads* the current field metadata.
- `MetadataFilter.name` / `MetadataFilter.description` were **removed** upstream
  on 2026-12-02 and drop out of the type with the next spec sync; rely on `key`
  and `type`.

## SDK

```ts
// Which fields are embedded for products?
const embedded = await client.ragIndexer.ragMetadata();
// → ["name", "description", "brand", ...]

// Which fields can be filtered on, and of what type?
const filters = await client.ragIndexer.filterMetadata();
for (const f of filters) console.log(f.key, f.type); // e.g. "price" "float"

// Rebuild the product index including RAG: a job you can poll
const job = await client.indexing.createReindexJob({ entityType: "PRODUCT", rag: true });
```

`MetadataFilter.type` is one of `string | integer | float | boolean | datetime |
date | time | dictionary | list | object`.

## Overriding the token

All methods take an optional trailing `auth` argument (default: the `"backend"`
service credential set). Pass `auth.service("other-set")` to use a different
configured credential set, or `auth.raw(token)` for a pre-obtained token.
