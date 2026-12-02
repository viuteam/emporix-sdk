# Indexing Service

Bindings for the Emporix **Indexing Service** (`/indexing/{tenant}/…`):
search-index provider configurations and reindex.

> **Server-side.** Defaults to the service (clientCredentials) token
> (`indexing.search_view` / `indexing.search_manage`).

```ts
const configs = await client.indexing.listConfigurations();
const algolia = await client.indexing.getConfiguration("ALGOLIA");
await client.indexing.createConfiguration({ provider: "ALGOLIA", /* … */ });
await client.indexing.updateConfiguration("ALGOLIA", { /* … */ });
await client.indexing.deleteConfiguration("ALGOLIA");

// public (read) configurations
await client.indexing.listPublicConfigurations();
await client.indexing.getPublicConfiguration("ALGOLIA");
```

## Provider names, one active provider, status codes

- **Provider names are case sensitive** — `"ALGOLIA"` or `"BATTERY_INCLUDED"`.
  Any other value (`"algolia"` included) is answered with `400`, not `404`.
  That applies to `getConfiguration`, `deleteConfiguration` and
  `getPublicConfiguration`.
- **Only one provider can be active per tenant.** `createConfiguration` and
  `updateConfiguration` fail with `409` while another provider is active —
  deactivate that one first.
- **`updateConfiguration` writes the provider in its first argument.** A
  `provider` inside the body is ignored.
- **Public configurations carry no `active` flag.** `IndexPublicConfig` lost the
  field in the 2026-12-02 spec sync; it now exists on `IndexConfig` only, so code
  that read `publicConfig.active` stops compiling. Read it from
  `listConfigurations()` (service token) instead.
- **`includedMixinPaths` and `excludedMixinKeys` are mutually exclusive** when
  `includedMixinPaths` is non-empty. Patterns start with the mixin name
  (`productInfo.badge`, `productInfo__main.badge`); an invalid pattern is a
  `400`.

## Reindex jobs

`createReindexJob` replaces the deprecated `reindex()` (removal 2026-12-01)
because it returns a job you can poll:

```ts
const job = await client.indexing.createReindexJob({ entityType: "PRODUCT", rag: true });
// 201 with the new job, or 200 with the job already IN_PROGRESS for that entityType

const page = await client.indexing.listReindexJobs({
  pageSize: 20,
  sort: "metadata.createdAt:desc",
  totalCount: true, // sent as the X-Total-Count request header, not a query param
});
const one = await client.indexing.getReindexJob("6a31424ef4ddd37d108f8168");
```

Every field on `ReindexJob` is optional in the spec, `id` included — so narrow
before you poll:

```ts
if (job.id) await client.indexing.getReindexJob(job.id);
```

## `BATTERY_INCLUDED`: a 400 may be about your credentials

On the `BATTERY_INCLUDED` provider every write validates the stored `indexName`
and `writeKey` against the search backend **before** it takes effect:

| Case | Status | Effect |
|---|---|---|
| credentials invalid | `400` | nothing written, no job created |
| validation unreachable | `502` | nothing written, no job created |

That applies to `createConfiguration`, `updateConfiguration`, `reindex`, and to
`createReindexJob` when `entityType` is `PRODUCT`. So a `400` from these calls
is not necessarily a malformed body — check the write key first. For
`createReindexJob`, a stored configuration that cannot be read is a `400` too.

> `reindex()` passed its announced removal date (2026-12-01), but the vendored
> spec of 2026-12-02 still lists `POST /indexing/{tenant}/reindex` as
> deprecated. The method stays until upstream removes the path; migrate to
> `createReindexJob` now.

All methods take an optional trailing `auth` argument (default: the `"backend"`
service credential set).
