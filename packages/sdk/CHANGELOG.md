# @viu/emporix-sdk

## 6.4.3

### Patch Changes

- [#522](https://github.com/viuteam/emporix-sdk/pull/522) [`4e1a26e`](https://github.com/viuteam/emporix-sdk/commit/4e1a26ea3280f434e368c2687e52b7bbc8b0fdb0) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - docs(sdk): document the token-exchange 502 for jwks_uri config entries
  
  `customers.exchangeToken` can now fail with `502` when the selected `tokenExchange` config entry uses `jwks_uri` and Emporix cannot load the identity provider's signing keys. The SDK surfaces it as `EmporixServerError` with `body.error === "token_exchange_keys_unavailable"` and does not retry it. The JSDoc and `docs/auth.md` describe the error and the signing-key cache, so a token signed with a freshly rotated key can be rejected until the cache expires. No API surface changed.

- [#522](https://github.com/viuteam/emporix-sdk/pull/522) [`5bea653`](https://github.com/viuteam/emporix-sdk/commit/5bea6538405fd9bf05c0c6a5bb932053d9c3d219) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: customer

## 6.4.2

### Patch Changes

- [#519](https://github.com/viuteam/emporix-sdk/pull/519) [`f3122be`](https://github.com/viuteam/emporix-sdk/commit/f3122be0f62abd3499a837bf24dd0f4f55ef3937) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service,catalog,category,fee,price,product,schema,tax-service

- [#519](https://github.com/viuteam/emporix-sdk/pull/519) [`75e3f01`](https://github.com/viuteam/emporix-sdk/commit/75e3f01335271dbf3e6baad4fbcad3fc88ed9eb2) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - docs(sdk): document schema text length limits and ai requiredScopes matching of the 2026-12-24 sync
  
  Schema attributes of type `TEXT` (and lists of text via `arrayType`) accept
  `minLength` and `maxLength`; the fields arrive through the generated types.
  The JSDoc on `schemas.updateSchema` now explains that an entity keeps being
  validated against the schema version its `metadata.mixins` URL names, so a
  changed limit applies only once that URL moves to the new version. The AI
  docs describe the clarified `requiredScopes` matching: `employee` does not
  match a service token, use `integration` for that.

## 6.4.1

### Patch Changes

- [#516](https://github.com/viuteam/emporix-sdk/pull/516) [`5fe80a6`](https://github.com/viuteam/emporix-sdk/commit/5fe80a6e41138bfbe7e113f851a61ee751425938) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service,cart,product,quote,schema,search-service,webhook

- [#516](https://github.com/viuteam/emporix-sdk/pull/516) [`0aa6f34`](https://github.com/viuteam/emporix-sdk/commit/0aa6f34416e899e360e41bcec85b13ac27152971) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - docs(sdk): document quote messages and the type narrowings of the 2026-12-21 spec sync
  
  No new endpoints: every operation in the synced specs was already wrapped. The
  sync changes types and behaviour, now documented:
  
  - **Quote:** `quotes.update` accepts `{ op: "ADD", path: "/message", value: { value } }`
    to add a message to a quote in `IN_PROGRESS`. A customer can no longer change the
    status of such a quote (`400`, `QUOTE_NOT_OPEN_FOR_CUSTOMER`). Update `path` is
    now typed `string`, so paths with real item ids compile without a cast.
  - **Type narrowings that can break existing code:** AI `llmConfig.baseProvider`
    is lowercase (`"openai" | "google" | "anthropic"`), the `commerce_events`
    trigger's `events` is a `string[]`, the Schema `404` error body names the
    missing id `schemaId` instead of `id`, and webhook `destinationUrl` (root and
    per event entry) plus `configuration` on create/replace are required.
  - **New fields:** the AI built-in `emporix_documentation` native tool,
    `temperature: 0.0`, schema `fileDetails` on `validateSchemaFile` errors,
    bulk-result `id`, `DECIMAL` array `precision`, and fractional bundle `amount`.
  
  None of this has been verified against a live tenant.

## 6.4.0

### Minor Changes

- [#514](https://github.com/viuteam/emporix-sdk/pull/514) [`4456619`](https://github.com/viuteam/emporix-sdk/commit/4456619252bc8810aee245879fd7bc9cea2c8ecf) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - feat(sdk): add routedBy to the ai ChatResponse for requests handed to another agent
  
  Emporix agents such as `ai-assistant` can now hand a chat request on to another
  agent. `client.ai.chat` replies carry an optional `routedBy` — the agent that
  handed the request on — while `agentId` is the agent that answered. If no agent
  could be selected, `chat` rejects with an `EmporixServerError` (`status` 502),
  and `chatStream` emits an `error` payload with `code: "ROUTING_FAILED"`. The
  JSDoc and `docs/ai.md` also describe the new `routing` stream payload, the
  `400` from `chatAsync` for chat-only agents, and reserved agent ids on
  `templates.clone` (`id`, `400`, `409`) and `upsertAgent`.

- [#511](https://github.com/viuteam/emporix-sdk/pull/511) [`ffa267e`](https://github.com/viuteam/emporix-sdk/commit/ffa267e16462fbdeb64d25445ad3cd073f639021) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service

### Patch Changes

- [#511](https://github.com/viuteam/emporix-sdk/pull/511) [`d58b1e5`](https://github.com/viuteam/emporix-sdk/commit/d58b1e5ed97a2cbecec6bd080d4dff029fe3ca44) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - docs(sdk): document ai session ownership and bcrypt legacy hashes from the 2026-12-17 spec sync
  
  Emporix now binds an agent chat session to the caller that first sent its
  `session-id`: a later `chat`, `chatAsync`, `chatStream`, `uploadAttachment` or
  `reuseAttachment` call from another customer, employee or anonymous session
  answers `403`. Because these methods default to the service token, pass the
  shopper's auth context on every call of a shopper's session. The JSDoc and
  `docs/ai.md` explain who may continue a session; `AgentSessionLog` entries
  carry a new `owner` field, and `ModifiedBy.type` gains `ANONYMOUS`.
  `AdminCustomerLegacyAuth.algorithm` accepts `"bcrypt"` next to
  `"hybris-sha512-uid-salt"` for `customerAdmin.importCustomers`.

## 6.3.0

### Minor Changes

- [#507](https://github.com/viuteam/emporix-sdk/pull/507) [`375a299`](https://github.com/viuteam/emporix-sdk/commit/375a2995bd03932746398cd128bcfa5ae7d1db9b) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: customer,customer-service,price

- [#507](https://github.com/viuteam/emporix-sdk/pull/507) [`f713984`](https://github.com/viuteam/emporix-sdk/commit/f7139848c79bea89bf71c042f2306b46df82056b) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - feat(price): add a vendorId read option to prices.list and prices.get
  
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

## 6.2.2

### Patch Changes

- [#503](https://github.com/viuteam/emporix-sdk/pull/503) [`d8fa271`](https://github.com/viuteam/emporix-sdk/commit/d8fa27145e882c89361b9ac0d7b0461326b47cc7) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service,import-service

- [#503](https://github.com/viuteam/emporix-sdk/pull/503) [`4107131`](https://github.com/viuteam/emporix-sdk/commit/410713148b7f4d4a699d1eaed4ab972fc82f9801) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - docs(sdk): document the 2026-12-11 import-service and ai-service changes
  
  `client.imports.triggerRun` and `retryRun` can now reject with a `429` once the tenant has used up its monthly import limit (`maxEntitiesPerMonth`); the SDK surfaces it once instead of retrying, and `getLicense()` reports the month's usage in `monthlyUsage` and whether the Import Service is `enabled`. The JSDoc no longer claims there is no `429`, documents the new `MISSING_REFERENCE` diagnostic kind and the `waiting` counter, and lists JSON next to CSV and XML for `uploadStreamFile`. The AI docs describe the new per-provider allowlist for `llmConfig.additionalParams`, which answers `400` for any other top-level key.

## 6.2.1

### Patch Changes

- [#500](https://github.com/viuteam/emporix-sdk/pull/500) [`c72b377`](https://github.com/viuteam/emporix-sdk/commit/c72b3779486908cae2ea0dcced480c8a3b52b5b1) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service,configuration,customer-segment,import-service,label-service,order-v2,product,quote,schema,search-service,sequential-id,shipping,webhook

- [#500](https://github.com/viuteam/emporix-sdk/pull/500) [`bc2598c`](https://github.com/viuteam/emporix-sdk/commit/bc2598cb74165b878393e1023c75f564684e1c2d) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - fix(sdk): keep the search queries array shorthand and document the 2026-12-09 order transitions
  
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

## 6.2.0

### Minor Changes

- [#497](https://github.com/viuteam/emporix-sdk/pull/497) [`e78b251`](https://github.com/viuteam/emporix-sdk/commit/e78b2518e14f6bbd8e1bad32607b69397109371e) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: cart,checkout,customer,customer-segment,customer-service,order-v2,quote,session-context

- [#497](https://github.com/viuteam/emporix-sdk/pull/497) [`b947f37`](https://github.com/viuteam/emporix-sdk/commit/b947f374174786740608fe71ee8f1b0a26389ead) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - feat(customer): support site-scoped customer accounts in login, sso and the current cart
  
  Emporix tenants can now set `customerAccountScope` to `SITE`: one email address
  can have a separate account on each site, and the auth calls must name the site.
  
  - `customers.login` takes the new `LoginInput` type (the generated
    `PasswordAuthentication`), so it accepts `siteCode`. Existing
    `{ email, password }` callers still compile.
  - `customers.socialLogin` and `customers.exchangeToken` take an optional
    `siteCode`, sent as a query parameter only when set.
  - `carts.getCurrent` no longer requires `siteCode`. When it is omitted, Emporix
    uses the customer's owning site, or the tenant's default site.
  - `siteCode` on signup, activation resend, customer profiles and token
    validation, and `site` on password reset, are available through the
    generated types.
  
  JSDoc and `docs/auth.md` describe the new site checks: cart, checkout and
  customer order reads answer `403` for a cart or order on another site than the
  customer token.

## 6.1.0

### Minor Changes

- [#494](https://github.com/viuteam/emporix-sdk/pull/494) [`d88066f`](https://github.com/viuteam/emporix-sdk/commit/d88066f1b62755109c026adfa929baaf542bdb91) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: approval-service,cart,customer-management,customer-segment,customer-service,iam,order-v2,payment,price,quote,returns,shopping-list
  
  Segment item assignments accept and return `mode` (`INCLUDE` / `EXCLUDE`), so a product can be excluded from a segment. The segment match body now uses `siteCode` instead of `site`. Shopping-list `metadata.createdAt` / `modifiedAt` are typed as ISO 8601 strings. Price match rows type `metadata.version` as a number.

### Patch Changes

- [#494](https://github.com/viuteam/emporix-sdk/pull/494) [`f89078d`](https://github.com/viuteam/emporix-sdk/commit/f89078d2d46eab5017019067b785a3b423103577) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - fix(price): build price matches on the spec's itemId after the upstream rename
  
  The Price spec now names the matched item `itemId`, as the API has always
  returned it, and no longer declares `itemRef`. `PriceMatch` is now built on the
  generated `itemId` type, which includes the localized `name`. The deprecated
  `itemRef` mirror is still filled in, and a response row that carries only
  `itemRef` still gets an `itemId`. `match` and `matchByContext` leave out items
  without a price, so match results back to your items by `priceId` or
  `itemId.id`.

## 6.0.1

### Patch Changes

- [#490](https://github.com/viuteam/emporix-sdk/pull/490) [`1e7276c`](https://github.com/viuteam/emporix-sdk/commit/1e7276c6e7d7c63e45d53413e1a5018cea30af73) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: cart, order-v2. Type corrections from upstream: `taxAggregate.lines` on the cart and order `calculatedPrice` is now typed as an array of tax lines (it was wrongly typed as a single object), and `CartCommandResult.data` no longer includes `null` — it is an object, an array, or absent for a 204. Code that read `taxAggregate.lines.taxValue` directly must now iterate the array.

## 6.0.0

### Major Changes

- [#482](https://github.com/viuteam/emporix-sdk/pull/482) [`a278cc2`](https://github.com/viuteam/emporix-sdk/commit/a278cc2798c3c250857a90ca26fcd353c65e6896) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): remove the legacy reindex endpoints — removed upstream
  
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

### Minor Changes

- [#486](https://github.com/viuteam/emporix-sdk/pull/486) [`3e06a8d`](https://github.com/viuteam/emporix-sdk/commit/3e06a8df7e0fac21a74bf81e5fe7293e90204b1b) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - feat(sdk): add quotes.send for the 2026-12-04 quote spec
  
  `client.quotes.send(quoteId, auth)` wraps the new `POST /quote/{tenant}/quotes/{quoteId}/send`: it emails a quote in `IN_PROGRESS`, with its PDF, to the quote's customer without changing the quote. It needs the employee `quote.quote_manage` scope; a customer token gets `403`, a quote in any other status `400`.
  
  The same sync makes incomplete quotes reachable through the existing type aliases: items without a price (`priceStatus: "MISSING"`, `incompletePricing: true`), quotes without addresses when `legalEntityId` is set, the `errorCode` values `QUOTE_ITEMS_WITHOUT_PRICE` / `QUOTE_ADDRESS_MISSING` / `QUOTE_ITEMS_WITHOUT_TAX_CLASS`, and `itemId` on quote items in the read shape. Brand, catalog and label types gain `mixins`; `docs/quote.md` and `docs/emporix-upstream-changelog.md` describe the behaviour.

### Patch Changes

- [#484](https://github.com/viuteam/emporix-sdk/pull/484) [`53a00ce`](https://github.com/viuteam/emporix-sdk/commit/53a00ce88fce4805391e57b927c62d56c516796e) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-rag-indexer,ai-service,approval-service,availability,brand-service,cart,catalog,category,coupon,currency-service,customer,customer-management,customer-segment,customer-service,import-service,indexing-service,label-service,order-v2,price,product,quote,schema,sequential-id,shipping,shopping-list,site-settings-service,vendor-service

## 5.2.1

### Patch Changes

- [#480](https://github.com/viuteam/emporix-sdk/pull/480) [`64dda98`](https://github.com/viuteam/emporix-sdk/commit/64dda9860561ebc4c1717b41bfd634e484999fb3) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: availability,indexing-service

- [#480](https://github.com/viuteam/emporix-sdk/pull/480) [`603d208`](https://github.com/viuteam/emporix-sdk/commit/603d208ed1971a576681886c8d63a9047477b6eb) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - docs(sdk): document the indexing provider rules from the 2026-12-02 spec sync
  
  `IndexingService` JSDoc and `docs/indexing.md` now describe the new upstream
  behaviour: provider names are case sensitive and an unknown one is answered with
  `400` instead of `404`; `createConfiguration` and `updateConfiguration` fail with
  `409` while another provider is active; `updateConfiguration` ignores a
  `provider` in the body. `IndexPublicConfig` no longer carries `active` — read it
  from `IndexConfig` via `listConfigurations()`. The `docs/indexing.md` examples
  used the lowercase `"algolia"`, which the API rejects; they now use `"ALGOLIA"`.

## 5.2.0

### Minor Changes

- [#477](https://github.com/viuteam/emporix-sdk/pull/477) [`e02585f`](https://github.com/viuteam/emporix-sdk/commit/e02585f2e2f475d5be4e338f4d3de4052d7baecc) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - feat(sdk): add auditLogs.listByCursor for the audit log's cursor pagination
  
  The Audit Logs (Changelog) Service can now page by cursor. `client.auditLogs.listByCursor({ q, pageSize, next, prev })` sends `pagination=cursor` and returns an `AuditLogCursorPage` with `items`, `hasNextPage`, and the `nextCursor` (older entries) / `prevCursor` (newer entries) read from the `x-next-cursor` / `x-prev-cursor` response headers. Cursor mode skips counting, so the page carries no totals. A cursor is bound to the `q` and `pageSize` it was issued with; changing either is a `400`. `auditLogs.list` is unchanged and stays in offset mode.
  
  Behaviour change upstream: the service's default time window, applied when `q` has no `occurredAt` lower bound, shrank from 30 to 7 days in both modes. An unfiltered `auditLogs.list()` now returns only the last week — add an explicit `occurredAt` range if you relied on the last month. The JSDoc and `docs/audit-logs.md` are updated, and `docs/import.md` now documents XML files for file-based import streams.

- [#477](https://github.com/viuteam/emporix-sdk/pull/477) [`509ba51`](https://github.com/viuteam/emporix-sdk/commit/509ba51a61bce75044bc5c7ccb6c687fe60020d0) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: audit-logs-changelog,import-service

## 5.1.0

### Minor Changes

- [#474](https://github.com/viuteam/emporix-sdk/pull/474) [`18e4dc4`](https://github.com/viuteam/emporix-sdk/commit/18e4dc4c8bf1aec3324771a5b470191a691e30da) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - feat(sdk): add bulk writes for categories, media, availability and products
  
  Wraps the nine endpoints Emporix added on 2026-11-23:
  
  - `categories.bulkCreate`, `categories.bulkPatch` and `categories.assignments.bulkRemoveByReference`;
  - `media.bulkCreate` (a JSON array for LINK assets, multipart with one file per item for BLOB assets), `media.bulkPatch` and `media.bulkRemove`;
  - `availability.patch` and `availability.bulkPatch` (JSON-Patch with upper-case `op`);
  - `products.bulkPatch`.
  
  Every bulk call takes up to 200 entries and resolves with one result per entry (`207` Multi-Status) instead of throwing for a failed entry. None of the partial updates creates a missing record. The methods are not yet verified against a live tenant.

- [#474](https://github.com/viuteam/emporix-sdk/pull/474) [`afdd51d`](https://github.com/viuteam/emporix-sdk/commit/afdd51dc60de97c60b04a56408cda2bd00a6e979) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: availability,category,media,product

## 5.0.0

### Major Changes

- [#468](https://github.com/viuteam/emporix-sdk/pull/468) [`53d295d`](https://github.com/viuteam/emporix-sdk/commit/53d295d202efb30d56c69809590c7958855293b6) Thanks [@amnael1](https://github.com/amnael1)! - feat(repo): support node 22, 24 and 26
  
  The packages now support the Node.js LTS lines 22, 24 and 26, and later LTS lines: `engines.node` is `^22.12.0 || ^24.0.0 || >=26.0.0`.
  
  - **Node 20 is no longer supported.** It has been end of life since 2026-04-30.
  - **The odd lines 23 and 25 are outside the range.** They are not LTS and are end of life.
    - npm and pnpm only warn about this.
    - Yarn 1 and installs with `engine-strict=true` fail.
  - **Node 26**, the active LTS since 2026-10-28, is tested alongside 22 and 24.
  
  There are no API changes. If you run Node 22.12+, 24 or 26, upgrading is a version bump. Bump all `@viu/emporix-*` packages together: their peer ranges move to the new majors, and npm 7+ rejects a mix of old and new majors with `ERESOLVE`. `@viu/emporix-sdk-angular` is still 0.x, so this breaking change is a minor bump there.

## 4.12.1

### Patch Changes

- [#465](https://github.com/viuteam/emporix-sdk/pull/465) [`02d3a2f`](https://github.com/viuteam/emporix-sdk/commit/02d3a2f138ed8343b74317de1b7effef680b564f) Thanks [@amnael1](https://github.com/amnael1)! - fix(sdk): keep web storage off servers that define it
  
  `createSessionStorage()` and `createLocalStorage()` now use Web Storage only where there is a `document`, and fall back to memory everywhere else.
  
  Node 26 defines a `sessionStorage` on the server that the whole process shares. So does Node started with `--localstorage-file` for `localStorage`, and Deno. Before this fix, the storage backends wrote into that store on such a server, so requests could share a customer token. During server-side rendering the React provider seeds `initialCustomerToken` into the storage, which made this reachable. On Node 26 the backends also no longer trigger Node's `localStorage is not available` warning.
  
  Browsers are unchanged. `@viu/emporix-sdk-react`, `-angular` and `-next` get the fix through their dependency on the SDK.

## 4.12.0

### Minor Changes

- [#463](https://github.com/viuteam/emporix-sdk/pull/463) [`1770cbe`](https://github.com/viuteam/emporix-sdk/commit/1770cbe25b8dd533b892cd049ea2afe4bc973013) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add webhook failed messages, jobs and delivery status
  
  `client.webhooks` wraps the eight operations Emporix added for events it could not deliver. Once a target has failed 100 times in a row, the service switches it off and stores its events instead:
  
  - `listFailedMessages` pages by number or by cursor (`nextCursor` / `prevCursor`) and filters by config, entry, event type, target type and `q`. `getFailedMessage` returns one message with its `payload`.
  - `resendFailedMessage` queues one message again. `restartFailedMessages` starts a job for a selection, which you follow with `getJob` / `listJobs`.
  - `deleteFailedMessage` and `deleteFailedMessages` drop messages without delivering them.
  
  The selection of `restartFailedMessages` and `deleteFailedMessages` has no default, because an empty selection means every stored message.
  
  `listConfigs` and `getConfig` now take `{ expand: "deliveryStatus" }`, which adds each delivery target's health. The original `listConfigs(auth)` and `getConfig(code, auth)` calls keep working. See `docs/webhook.md`.

## 4.11.4

### Patch Changes

- [#461](https://github.com/viuteam/emporix-sdk/pull/461) [`ca36436`](https://github.com/viuteam/emporix-sdk/commit/ca3643635157de5b3c5d9c5b35e8ad216ef8a18b) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service,webhook

## 4.11.3

### Patch Changes

- [#457](https://github.com/viuteam/emporix-sdk/pull/457) [`a5fcdaa`](https://github.com/viuteam/emporix-sdk/commit/a5fcdaa6b5d05f87de0722a930699dcd99be93c8) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service,cart,indexing-service,order-v2,product

## 4.11.2

### Patch Changes

- [#455](https://github.com/viuteam/emporix-sdk/pull/455) [`8269d0c`](https://github.com/viuteam/emporix-sdk/commit/8269d0c0a6a02a131640a223580e917a9f665236) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: price

## 4.11.1

### Patch Changes

- [#452](https://github.com/viuteam/emporix-sdk/pull/452) [`00cf421`](https://github.com/viuteam/emporix-sdk/commit/00cf4212331dee47021110a02815e4909c6112fd) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: brand-service,import-service,indexing-service,product,site-settings-service

## 4.11.0

### Minor Changes

- [#450](https://github.com/viuteam/emporix-sdk/pull/450) [`6d08594`](https://github.com/viuteam/emporix-sdk/commit/6d08594adcb4b8924d2fd867ce63eed452baa637) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add a proxy mode for a Backend for Frontend that holds the tokens
  
  `EmporixConfig.proxy` (`{ headers?, credentials?, onUnauthorized? }`) runs the client behind a same-origin Backend for Frontend (BFF), the architecture of RFC 10017 (OAuth 2.0 for Browser-Based Applications). The browser then holds no token at all.
  
  With it set, the client:
  
  - requests no token: no anonymous login or refresh, no client credentials, no customer refresh;
  - sends no `Authorization` header on any request — JSON calls, raw responses and server-sent event streams alike;
  - sends `proxy.headers` (for example `{ "X-CSRF": "1" }`) and `fetch`'s `credentials` (default `"same-origin"`) on all three;
  - answers a 401 by calling `proxy.onUnauthorized` and every listener registered with the new `client.onUnauthorized(listener)`, then throwing `EmporixAuthError`, without a retry.
  
  `auth.customer()` and `auth.anonymous()` are still accepted but decide nothing on the wire. `auth.service()` throws before any request is made. `tokenProvider`, `credentials.backend` and `credentials.custom` throw at construction. `host` may now be a path such as `/emporix`, resolved against `location.origin` per request.
  
  Also new: `createProxySessionStorage` and `PROXY_CUSTOMER_TOKEN`, the storage view the React and Angular bindings use, and `createProxyModeTokenProvider`. Without `proxy` nothing changes. See `docs/bff.md`.

## 4.10.0

### Minor Changes

- [#448](https://github.com/viuteam/emporix-sdk/pull/448) [`9805297`](https://github.com/viuteam/emporix-sdk/commit/9805297c8e6e959ecbcae7ece4eb146ef5f189ed) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): queue a failed import file again, and document customer and legal-entity search
  
  `client.imports.requeueStreamFile(streamId, fileId)` puts a `FAILED` file back at the end of a file-based stream's queue, so the next run reads the content the service already holds. It is not retried on a 5xx: a requeue that went through leaves the file `PENDING`, and a repeat answers `409`. The JSDoc of `triggerRun`, `retryRun` and the file-queue types now describes `lastProcessed` and the new `404` / `400` answers.
  
  The Search Service accepts `customer` and `legal-entity` as a type besides custom schema types, with the matching read scopes; the `SearchService` JSDoc and the search docs say so, and describe index `analyzers` and `itemFields`. New type alias `SearchIndexAnalyzer`.

### Patch Changes

- [#447](https://github.com/viuteam/emporix-sdk/pull/447) [`c2703d9`](https://github.com/viuteam/emporix-sdk/commit/c2703d9c8c0ee61ac7230479c83c49439eef7724) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: product,returns,schema

## 4.9.4

### Patch Changes

- [#444](https://github.com/viuteam/emporix-sdk/pull/444) [`50a7401`](https://github.com/viuteam/emporix-sdk/commit/50a74013dc6f591fd3fc3b5a9090549605e22990) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: import-service

## 4.9.3

### Patch Changes

- [#441](https://github.com/viuteam/emporix-sdk/pull/441) [`d7554ab`](https://github.com/viuteam/emporix-sdk/commit/d7554ab48c4fec254046789c19cc35d0e91b245e) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: iam

## 4.9.2

### Patch Changes

- [#439](https://github.com/viuteam/emporix-sdk/pull/439) [`1ecb3ba`](https://github.com/viuteam/emporix-sdk/commit/1ecb3ba67d165f206330d53a516aa2dc047ff3b3) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: iam

## 4.9.1

### Patch Changes

- [#436](https://github.com/viuteam/emporix-sdk/pull/436) [`aa748b6`](https://github.com/viuteam/emporix-sdk/commit/aa748b610d1b264743ed0fe5f35ec4e7138e4f29) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-rag-indexer,ai-service,indexing-service,search-service

## 4.9.0

### Minor Changes

- [#433](https://github.com/viuteam/emporix-sdk/pull/433) [`989fff3`](https://github.com/viuteam/emporix-sdk/commit/989fff32c4ce0c202c34812f0b3f9b3fac7642da) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): manage the file queue of a file-based import stream
  
  The Import Service can now read delimited files (CSV and its variants). Five new `client.imports` methods manage a stream's file queue: `listStreamFiles`, `uploadStreamFile` (multipart, `fileName` required), `getStreamFileLimits`, `setStreamFileOrder` and `deleteStreamFile`, with the new types `ImportFile`, `ImportFileStatus`, `ImportFileQueue` and `ImportFileUploadLimits`. An upload is not retried on a 5xx, because the service dedupes on the content hash and a repeat of an upload that went through answers `409`.
  
  The vendored spec also brings the reconciled run counters (`collapsed`, `embedded`), `filesRead` / `fileNames` on run streams, `sourceDataset` and `fileMode` on streams, and documented error codes including `CONFIGURATION`, `EXTERNAL_SYSTEM` and `REJECTED_BY_SOURCE`. They arrive through the existing type aliases.

## 4.8.0

### Minor Changes

- [#431](https://github.com/viuteam/emporix-sdk/pull/431) [`1321bdd`](https://github.com/viuteam/emporix-sdk/commit/1321bddbb9851eeb719757ed06093c66ea55ae44) Thanks [@amnael1](https://github.com/amnael1)! - Filter the category trees.
  
  - **`categories.listTrees(params, auth)`** sends the three filters the specification declares on `GET /category-trees`, which `tree()` never sent. `type` (`STANDARD` or `CLASSIFICATION`) arrived with the 2026-10-26 specification; `categoryIds` and `showUnpublished` were there before. `tree(auth)` keeps working and is `listTrees({}, auth)`. The new `CategoryTreeListParams` type is exported.
  - **`categoryIds`** goes out comma-joined. Emporix reads that like the repeated form, which was checked against a live tenant. An empty list matches nothing and sends no request.
  - **`showUnpublished`** needs `category.category_read_unpublished`. An anonymous token is refused with 403.
  - **`useCategoryTree({ filter })` and `injectCategoryTree({ filter })`** pass a filter through. Angular takes it as a signal. Each filter gets its own cache entry. Without a filter, the cache key is unchanged.
  - **Filter by `type` with care.** On the `viu` tenant on 2026-10-27, 27 trees came back for neither `STANDARD` nor `CLASSIFICATION`, only unfiltered.

## 4.7.2

### Patch Changes

- [#427](https://github.com/viuteam/emporix-sdk/pull/427) [`6c56ca9`](https://github.com/viuteam/emporix-sdk/commit/6c56ca9d37727d5565aaa570ee708888efb0834c) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: category,label-service,media,reward-points,tax-service

## 4.7.1

### Patch Changes

- [#424](https://github.com/viuteam/emporix-sdk/pull/424) [`7886fc6`](https://github.com/viuteam/emporix-sdk/commit/7886fc6c3704311346109ae0db0cca3ea9ca08b0) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: product,schema

## 4.7.0

### Minor Changes

- [#422](https://github.com/viuteam/emporix-sdk/pull/422) [`0bdd13a`](https://github.com/viuteam/emporix-sdk/commit/0bdd13a7d906853941958d8cf95c6331984b52f8) Thanks [@amnael1](https://github.com/amnael1)! - Variants of both models.
  
  - **`listVariantChildren` finds dynamic variants.** It searched only `productType:VARIANT parentVariantId:<id>`, so a DYNAMIC_VARIANT tree answered `[]`. It now also searches `parentVariantPath:<id>`, which returns the DYNAMIC_VARIANT descendants of every level (checked against a live tenant). Both results are typed as the new `ProductVariant`. `useVariantChildren` and `injectVariantChildren` pick this up.
  - **`Product` covers all five product types.** `VARIANT` and `DYNAMIC_VARIANT` products were missing from the union although every read returns them. `ProductVariant` carries `parentVariantId` and, for dynamic variants, `parentVariantPath`.
  - **`products.get(id, auth)`.** The auth context can go second. `get(id, undefined, auth)` keeps working and is deprecated — its second parameter was never used.

- [#422](https://github.com/viuteam/emporix-sdk/pull/422) [`508a6c7`](https://github.com/viuteam/emporix-sdk/commit/508a6c71dcfb2049f53cd5fb8716eae984875c9d) Thanks [@amnael1](https://github.com/amnael1)! - **Type change — `salesOrders.update` resolves to `void`.** The `PATCH` answers `204` without a body, so it always resolved to `undefined` despite promising an `Order`. `useUpdateSalesOrder` (React) and `updateSalesOrder` of the Angular order mutations follow; both still invalidate the sales-order queries, so a mounted read refetches the order. Code that read the result was already broken; it now fails to compile instead.

- [#422](https://github.com/viuteam/emporix-sdk/pull/422) [`8e0ef4d`](https://github.com/viuteam/emporix-sdk/commit/8e0ef4dc42b80ace4eac6a8132a71340a36cb2d9) Thanks [@amnael1](https://github.com/amnael1)! - Align the Schema Service writes with the spec, and add `EmporixConflictError`.
  
  - **`patchInstance` sends RFC-6902 operations.** It sent a partial instance, which the API does not take; it now takes a `CustomInstancePatch` (`[{ op, path, value }]`) and resolves on the `204`.
  - **Type change — the writes resolve to what the API answers.** `createSchema`, `createCustomEntity` and `createInstance` resolve to the `201`'s id envelope (`SchemaCreated`, `CustomEntityCreated`, `CustomInstanceCreated`). `updateCustomEntity` and `replaceInstance` are upserts: the id envelope on a `201`, `undefined` on a `204`. `updateSchema`, `setSchemaTypes` and `patchInstance` resolve to `void`. They promised the full resource before, which never came back.
  - **Type change — the drafts follow the spec.** `SchemaDraft` takes the mixin key `id`; `CustomInstanceDraft` takes an own `id`, `owner` and `metadata.mixins`; `replaceInstance` takes the new `CustomInstanceReplace` with `metadata.version` for optimistic locking. `CustomEntityDraft` now requires `id` and has no `attributes` (the API takes neither shape otherwise); `updateCustomEntity` takes the new `CustomEntityUpdate` (`name`, `metadata.version`).
  - **Custom entity types as schema targets.** `SchemaDraft.types`, `setSchemaTypes` and the `listSchemas` filter take a `SchemaTargetType` — a `SchemaTypeName` or the id of a custom entity, which the spec allows.
  - **`EmporixConflictError`.** A `409` — a stale `metadata.version`, an id that already exists — is now thrown as `EmporixConflictError` instead of a plain `EmporixError`. It extends `EmporixError`, so existing catches still work.
  
  The type changes only affect code that, per the spec, did not work before — hence a minor rather than a major.

## 4.6.7

### Patch Changes

- [#419](https://github.com/viuteam/emporix-sdk/pull/419) [`f412b3a`](https://github.com/viuteam/emporix-sdk/commit/f412b3a02e804ae480a3c45c5ee97e478b1dbef5) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service

## 4.6.6

### Patch Changes

- [#417](https://github.com/viuteam/emporix-sdk/pull/417) [`82a17b9`](https://github.com/viuteam/emporix-sdk/commit/82a17b948e19abe97e9742bb2b0621a16f62da23) Thanks [@amnael1](https://github.com/amnael1)! - docs(sdk): sync the search service spec for the CONTAINS filter
  
  Search filters gain the `CONTAINS` operator: a case- and diacritic-insensitive substring match on a field indexed with `text: true`. It is available on `client.search.search` through `SearchFilterNode` without an SDK change. The search docs now list it, and their examples write the custom schema type in upper case (`VEHICLE`), as upstream does.

## 4.6.5

### Patch Changes

- [#413](https://github.com/viuteam/emporix-sdk/pull/413) [`db008c3`](https://github.com/viuteam/emporix-sdk/commit/db008c3e393c032aa56312e045fde456979a220a) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: cart,coupon,order-v2

## 4.6.4

### Patch Changes

- [#411](https://github.com/viuteam/emporix-sdk/pull/411) [`bb55ec1`](https://github.com/viuteam/emporix-sdk/commit/bb55ec13a8cf45574d217cf1dffe34dcca7b0353) Thanks [@amnael1](https://github.com/amnael1)! - docs(sdk): sync the import service spec for queued import runs
  
  Emporix now queues import runs. `client.imports.triggerRun` and `retryRun` return the run `QUEUED` instead of `RUNNING`, answer `409` while the configuration already has a run `QUEUED`, `RUNNING` or `RESUMABLE`, and no longer answer `429` when `maxConcurrentImports` is reached — the run waits instead. `ImportRun` gains the `RESUMABLE` status, `executionStartedAt`, `queueWaitingFor`, `queuePosition`, `supersededRequests` and `lastRequestedAt`; `startedAt` now means when the run was requested, and `mappingVersions` is absent while a run is queued. `cancelRun` stops a `RESUMABLE` run only with `force: true`. Code that waits for `RUNNING` after triggering a run must accept `QUEUED` too.

## 4.6.3

### Patch Changes

- [#408](https://github.com/viuteam/emporix-sdk/pull/408) [`a9d5398`](https://github.com/viuteam/emporix-sdk/commit/a9d5398a72c196bfe0789d1213e2b14601218ad0) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: schema

## 4.6.2

### Patch Changes

- [#406](https://github.com/viuteam/emporix-sdk/pull/406) [`16e90f5`](https://github.com/viuteam/emporix-sdk/commit/16e90f5dadc0111255ed7c5f42680e7880517be9) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: import-service

## 4.6.1

### Patch Changes

- [#404](https://github.com/viuteam/emporix-sdk/pull/404) [`9570c99`](https://github.com/viuteam/emporix-sdk/commit/9570c9932f393c695c593fe31f2a7c0bfda24c06) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: quote

## 4.6.0

### Minor Changes

- [#402](https://github.com/viuteam/emporix-sdk/pull/402) [`fbd96d3`](https://github.com/viuteam/emporix-sdk/commit/fbd96d37877324e99a4ea000dcbc93b1cce55a4f) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add search index export and import
  
  `client.search.exportIndexes(selections)` packs the configuration of the selected search indexes, and `client.search.importIndexes(pkg)` creates or updates each of them, typically on another tenant, resolving to one result per index with the build job's id when one started. The import is not atomic: indexes before a failing one stay written. `upsertIndex` no longer needs `metadata.version` on an update; when sent, it still guards against a stale write with `409`.

## 4.5.0

### Minor Changes

- [#398](https://github.com/viuteam/emporix-sdk/pull/398) [`0535c76`](https://github.com/viuteam/emporix-sdk/commit/0535c769219471e120b39eac47695ef8ea219ea8) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add the search service
  
  New `client.search` (`SearchService`) over Emporix's Search Service, which is in preview and supports custom schema types only: `search` runs a direct or a saved search on one type, `listSavedSearches` / `getSavedSearch` / `upsertSavedSearch` / `deleteSavedSearch` manage saved searches, `listIndexes` / `getIndex` / `upsertIndex` / `deleteIndex` manage the indexes, and `listJobs` / `getJob` track the jobs that build them. Both lists span every type unless `type` is given. The upserts resolve to the created id (or the build job's id) and to `undefined` when nothing new was created. Server-side; defaults to the service token.

## 4.4.0

### Minor Changes

- [#392](https://github.com/viuteam/emporix-sdk/pull/392) [`049afee`](https://github.com/viuteam/emporix-sdk/commit/049afee59ee6a3c582a3cc32f395e5bf447df935) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): send Content-Language on writes
  
  Localized fields sent as maps of translations (`name: { de: "Stuhl", en: "Chair" }`)
  now reach Emporix without a `fetch` override. Without a `Content-Language` header,
  most services read localized fields as plain strings in the tenant's default
  language and answer a map with a 400 — «localized values must be of String type
  when the Content-Language header is not set to all languages».
  
  - **`contentLanguage` in `EmporixConfig`** — sent as `Content-Language` on every
    request that carries a body, never on a `GET`: `"*"` for maps, a language code
    such as `"de"` for plain strings. Unset, nothing changes and no header is sent.
  - **Per call on product and category writes** — `contentLanguage` in
    `ProductWriteOptions` (`create`, `update`, `replace`, `bulkCreate`, `bulkUpdate`)
    and in the new `CategoryWriteOptions` (`create`, `update`, `patch`) overrides the
    client default for that request.
  
  The other writes with localized payloads — product templates, price models,
  catalogs, brands, currencies and the rest — have no options argument and use the
  client default. The template and price-model input types allow only maps, so those
  writes need `contentLanguage: "*"`. `docs/products.md` shows how to send a single
  call in another language through a second client that shares the token provider.

## 4.3.1

### Patch Changes

- [#389](https://github.com/viuteam/emporix-sdk/pull/389) [`784d80e`](https://github.com/viuteam/emporix-sdk/commit/784d80e4fc24b01e9e9fc5667d8e85dc0cad2433) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service

## 4.3.0

### Minor Changes

- [#387](https://github.com/viuteam/emporix-sdk/pull/387) [`46f6caa`](https://github.com/viuteam/emporix-sdk/commit/46f6caa6206d975a97a1aa829f93b6159bf8df2f) Thanks [@amnael1](https://github.com/amnael1)! - Align `media.update` and the helpers built on it with the Media spec.
  
  - **`attachToProduct` / `detachFromProduct` follow the spec** (checked against the spec, not a live tenant). They sent a JSON `PUT` of `{ type, refIds }`, which the spec rejects for both asset types: a BLOB takes no JSON `PUT`, and a LINK's requires `access` and `url`. They now send a JSON Patch that touches only `refIds` (`add /refIds/-`, `replace /refIds`) and still resolve to the asset, with the change applied.
  - **Type change — `update()` and `replaceFile()` resolve to `void`.** The `PUT` answers `204` with no body, so they always resolved to `undefined` at runtime despite promising an `Asset`. Code that read the result was already broken; it now fails to compile instead.
  - **Type change — the JSON body of `update()` is `AssetUpdateLinkInput`.** The spec takes JSON only for a LINK asset. A BLOB is replaced with `{ kind: "blob", file, body }` (or `replaceFile()`), and its metadata alone is changed with `patch()`. `AssetUpdateInput` stays exported but is deprecated.
  
  Both type changes only affect code that, per the spec, did not work before — hence a minor rather than a major.

- [#388](https://github.com/viuteam/emporix-sdk/pull/388) [`4d8685e`](https://github.com/viuteam/emporix-sdk/commit/4d8685eeb5138a8d1198f6257e8abb5ae35be236) Thanks [@amnael1](https://github.com/amnael1)! - Follow what the live Media API requires on top of the spec, found by running the facade against a tenant.
  
  - **Type change — `update()` requires `metadata.version`** in both bodies (`AssetUpdateLinkInput`, `AssetUpdateBlobInput`). The spec marks it optional, but the API answers `400` «`metadata.version` is required for update» without it.
  - **`replaceFile()` works without a `version`.** It sent none and got that `400`; it now reads the current version first. Pass `version` for optimistic locking (a stale one gets a `409`).
  - **`attachToProduct` / `detachFromProduct` return the asset as read back after the patch.** The API answers `204` to a reference to a product that does not exist and drops it, so the locally computed result could claim an attachment that never happened.

## 4.2.4

### Patch Changes

- [#381](https://github.com/viuteam/emporix-sdk/pull/381) [`f151f7c`](https://github.com/viuteam/emporix-sdk/commit/f151f7ca11c32d1aa68355a5efbf36286e7b78ac) Thanks [@amnael1](https://github.com/amnael1)! - Export from the package root every type a public method takes or returns. These were reachable only through a subpath or not at all, so a call like `imports.getLicense()` returned an `ImportLicense` that could not be named: `ImportStats`, `ImportStatsQuery`, `ImportJobGroup`, `ImportHealthThresholds`, `ImportLicense`, `LegalEntitySearchInput`, `QuoteReasonsResource`, `CustomerTokenValidation`, `CartItemBatchEntry`, `CartItemsBatchResponse`, `SegmentGroup`, `SegmentGroupInput`, `SessionContextData`, `SiteAddress`, `SiteHomeBase`, and the AI sub-resources `AgenticCrudResource`, `JobsResource`, `TemplatesResource`, `LogsResource` and `AnalyticsResource`. Type-only; no runtime change.

## 4.2.3

### Patch Changes

- [#374](https://github.com/viuteam/emporix-sdk/pull/374) [`3418d90`](https://github.com/viuteam/emporix-sdk/commit/3418d9066fa2f9f1ec83a0499f1fa365cbee21b0) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-rag-indexer,ai-service,approval-service,audit-logs-changelog,availability,cart,category,checkout,customer,customer-segment,customer-service,import-service,indexing-service,label-service,order-v2,price,product,sequential-id,session-context,shopping-list

## 4.2.2

### Patch Changes

- [#372](https://github.com/viuteam/emporix-sdk/pull/372) [`b89a81a`](https://github.com/viuteam/emporix-sdk/commit/b89a81a9eed1cdbf781757d5e5f09820f6cb04af) Thanks [@amnael1](https://github.com/amnael1)! - docs(sdk): document published mappings and aborted import runs
  
  The import types and `triggerRun` / `retryRun` now describe the Import Service change of 2026-09-28, which the types already carried: a run executes each stream's published mappings, a dry run checks the drafts with `mappings: "draft"`, and runs report `mappingVersions` and `dryRunPublished`. They also name the trap that came with it — a run refused for never-published mappings still resolves with `200` and only then finishes `ABORTED`, so read the run back before treating it as started.

## 4.2.0

### Minor Changes

- [#361](https://github.com/viuteam/emporix-sdk/pull/361) [`2d33114`](https://github.com/viuteam/emporix-sdk/commit/2d33114f8f7177e1d2178d46633ff3ac976ba3b4) Thanks [@amnael1](https://github.com/amnael1)! - feat(cart): add carts.execute for cart command chains
  
  `client.carts.execute(cartId, commands, auth, { onError, versioning })` wraps
  Emporix's new `POST /cart/{tenant}/carts/{cartId}/execute`: up to ten cart
  operations on one cart in a single request, typically `AddCartItem` followed by
  `GetCart`, so the calculated cart comes back with the write. `CartCommand` types
  each command's `data` from its REST operation. With the default
  `onError: "fail"`, a failed command throws the error its REST call would have
  thrown — the commands before it are already applied; `onError: "resume"`
  returns every result. See `docs/cart.md`.
  
  React: `useCartCommands(cartId?)` runs a chain on the active cart and adopts a
  trailing `GetCart` straight into the `useCart` cache — an add-to-cart costs one
  request instead of the write plus a refetch. Any other chain, and any failure,
  invalidates the cart.
  
  Angular: `injectCartMutations().execute(commands, opts?)` runs a chain and
  invalidates the cart after success and after a failure.

### Patch Changes

- [#356](https://github.com/viuteam/emporix-sdk/pull/356) [`bde9867`](https://github.com/viuteam/emporix-sdk/commit/bde986759fd0b0869058d3e975a563fa761ec5a6) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: cart

## 4.1.0

### Minor Changes

- [#354](https://github.com/viuteam/emporix-sdk/pull/354) [`f83f908`](https://github.com/viuteam/emporix-sdk/commit/f83f9083024e9dba2e96119118debee616ae9a9a) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): page listAgents and listConversations
  
  Both took only `auth`, so they returned the server's first page with no way to reach the rest. They now take a query first — `q`, `pageNumber`, `pageSize`, `sort`, `fields`, and for agents `expand` — like every other AI list method: `listAgents({ pageNumber: 2 }, auth)`. The original `listAgents(auth)` still works: an auth context in the first position is recognised and never sent as query parameters.

- [#350](https://github.com/viuteam/emporix-sdk/pull/350) [`7def25c`](https://github.com/viuteam/emporix-sdk/commit/7def25c7a082ba6c0214e8a890395376162ff9a6) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): send paging, sort and fields on every AI search
  
  The ten AI search methods — `searchAgents`, `searchConversations`, `search` on `tools`, `mcpServers`, `tokens`, `oauths`, `templates` and `jobs`, and `logs.searchRequests` / `logs.searchSessions` — sent their input as the request body only. Emporix reads paging, sort and fields from the query string, so every search returned the server's first page with no way to reach the rest.
  
  They now take `pageNumber`, `pageSize`, `sort` and `fields` next to `q` (the new `SearchPaging` type) and send them as query parameters; `q` stays in the body. A call without them goes out exactly as before.

- [#354](https://github.com/viuteam/emporix-sdk/pull/354) [`6e4c051`](https://github.com/viuteam/emporix-sdk/commit/6e4c0515b51285b6bcdddfb7a04de39a94751cc4) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): wrap the last four never-built endpoints, and fix employee shopping-list edits
  
  - `orders.listTransitions(orderId, auth, { saasToken? })` — the status transitions the customer may trigger on one of their orders, for example whether it can still be cancelled. React gets `useOrderTransitions(orderId)` and Angular `injectOrderTransitions(orderId)`; both refresh after a cancel or transition.
  - `iam.users.listForVendor(vendorId, auth)` lists a vendor's Management Dashboard users with their groups; `iam.users.removeFromAllGroups(userId, auth)` takes a user out of every group at once.
  - `shoppingLists.getForCustomer(customerId, auth, { name? })` reads one customer's lists.
  
  **Fix:** with a service token, `shoppingLists.addItem`, `removeItem` and `setItemQuantity` now read the target customer's list through `getForCustomer`. They read through `list()`, which for an employee returns every customer's lists and ignores the name — so the first list of that name could belong to another customer, and its items were written into this one. A customer token still reads the caller's own lists.

- [#350](https://github.com/viuteam/emporix-sdk/pull/350) [`758b023`](https://github.com/viuteam/emporix-sdk/commit/758b02396392181fd316c2c9c839b359cce263ab) Thanks [@amnael1](https://github.com/amnael1)! - feat(media): add getDownloadUrl and startUploadSession for direct storage transfers
  
  `client.media.getDownloadUrl(assetId, { disposition? })` returns a URL that serves the file straight from storage — signed for 15 minutes for a private asset, permanent for a public one — with no size limit and no Emporix token needed to open it. Emporix now recommends it over `download()`, which answers `413` once a file exceeds 30 MB.
  
  `client.media.startUploadSession(input)` creates a `PENDING` asset and returns the storage request to send the file with, which a browser can make without an Emporix token. Direct upload has to be enabled for the tenant by Emporix Support; until then the call throws a `403` whose message is `direct upload is not enabled for this tenant`.
  
  `AssetDownloadUrl`, `AssetDownloadUrlQuery`, `AssetUploadSession` and `AssetUploadSessionInput` are exported from the package root, and so is `AssetPatch`, which was missing there.

- [#352](https://github.com/viuteam/emporix-sdk/pull/352) [`54464af`](https://github.com/viuteam/emporix-sdk/commit/54464af75fdfb0e2cc51f16c6d99373f50664faf) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): send paging and sort on every remaining POST search
  
  Nine search methods outside the AI service sent their whole input as the request body: `companies.search`, `customerAdmin.searchCustomers`, `vendors.searchVendors`, `segments.search`, `segments.customers.search`, `segments.groups.search`, `segments.items.search`, `prices.lists.search` and `prices.lists.searchPrices`. Emporix reads paging and sort for these endpoints from the query string, so each one returned only the first page — a `pageNumber` passed in the input went into the body and was ignored.
  
  They now send `pageNumber`, `pageSize` and `sort`, and — where the endpoint declares them — `fields`, `expand`, `legalEntityId` and `customerId` as query parameters, keeping the rest in the body. `prices.search` sends `expand` and `fees.searchItemFeesByProductIds` sends `siteFallback` the same way. The input types gained these keys, and `SearchPaging` is exported from the package root. A call without them goes out exactly as before.

## 4.0.1

### Patch Changes

- [#347](https://github.com/viuteam/emporix-sdk/pull/347) [`56be0ea`](https://github.com/viuteam/emporix-sdk/commit/56be0ea9dba7d9bd5c27d0eb41d59fcc046f75e3) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: media

## 4.0.0

### Major Changes

- [#346](https://github.com/viuteam/emporix-sdk/pull/346) [`f2a70d4`](https://github.com/viuteam/emporix-sdk/commit/f2a70d41709369082cf183cf7db159031c0f549e) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): send the chat session from `chat` and `chatAsync` — options second, auth third
  
  **Breaking: `client.ai.chat(input, auth)` and `client.ai.chatAsync(input, auth)`
  are now `(input, opts, auth)`**, the order `chatStream` already used.
  `opts.sessionId` is sent as the `session-id` header.
  
  Until now only `chatStream` could send that header, so a synchronous or
  asynchronous chat could neither continue a conversation (continuity needs the
  header plus `enabledMemory` on the agent) nor use an attachment, which the
  service resolves inside the session its upload or reuse returned. The chat body
  has no `sessionId` field; the header is the only way.
  
  **Migrating:** `chat(input)` and `chatAsync(input)` are unchanged. A call that
  passes an auth context second becomes `chat(input, {}, auth)`. Passing it second
  now **throws** (`pass the auth context third`) instead of being read as options
  — which in plain JavaScript would have run the call on the default service token
  without a word. `chatStream` refuses the same mistake.
  
  `ChatOptions` is the new shared options type; `ChatStreamOptions` remains as a
  deprecated alias of it.

- [#340](https://github.com/viuteam/emporix-sdk/pull/340) [`3977a77`](https://github.com/viuteam/emporix-sdk/commit/3977a7767e0dc82fe1f6d70a21d76ac8da7a82e7) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): remove the Pick-Pack service — upstream End of Life
  
  **Breaking: `client.pickPack` and every Pick-Pack type are gone.**
  
  Emporix retired the Pick-Pack Service. It was deprecated on 2026-05-25 with
  removal announced for 2026-08-24, and on 2026-09-16 all twelve endpoints and the
  API reference were taken down — see "Pick-pack Service - removal of deprecated
  endpoints" in the [Emporix changelog](https://developer.emporix.io/changelog)
  and [emporix/api-references#497](https://github.com/emporix/api-references/pull/497).
  The service's `@deprecated` marker in this SDK already announced the removal.
  
  Nothing here could keep working: every `/pick-pack/{tenant}/…` operation —
  orders, order cycles, assignees, packaging, packing events and recalculation
  jobs — no longer exists. Keeping `client.pickPack` would have shipped a facade
  that only ever answers 404 while looking like a working API, which is worse than
  removing it.
  
  Removed: the `pickPack` client property; `PickPackService` and its twelve
  methods (`listOrders`, `getOrder`, `updateOrder`, `finishOrder`,
  `listOrderCycles`, `addAssignee`, `removeAssignee`, `updatePackaging`,
  `createEvent`, `listEvents`, `triggerRecalculation`, `getRecalculationJob`); the
  types `PickOrder`, `PickOrderList`, `OrderStatusChange`, `PackagingProductsChange`,
  `Assignee`, `OrderEntryEventCreate`, `PackingEvent`, `PackingEventList`,
  `OrderCycleList`, `RecalculationJobInput`, `RecalculationJob`, `PickPackAck` and
  `RecalculationJobCreated`; the generated types, the vendored spec, the
  `"pick-pack"` logger channel and `docs/pick-pack.md`.
  
  **If you used it:** there is no replacement in the Emporix API.
  
  This also unblocks the `Emporix API Sync` workflow, which has failed on every run
  since 2026-09-17 — `fetch-specs` requests each vendored spec and throws on a
  non-200, so the 404 on `orders/pick-pack/api-reference/api.yml` stopped the whole
  sync after 33 successful fetches and left the remaining nine unrequested. That fail-fast is deliberate and stays, as it
  did for the SEPA Export removal in 3.0.0: a silently skipped spec would
  regenerate types without a service and nobody would notice.

### Minor Changes

- [#341](https://github.com/viuteam/emporix-sdk/pull/341) [`aa9f411`](https://github.com/viuteam/emporix-sdk/commit/aa9f411308e775efc8f4e17f089fe6316caaeb36) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): sync with the 2026-09-14 … 2026-09-25 Emporix changes — segment IAM groups, import run diagnostics, attachment reuse
  
  Nine new endpoints are wrapped; every vendored spec that changed is back at full
  coverage (customer-segment 36/36, import-service 24/24).
  
  **Customer segments.** `client.segments.listMine()` calls the new
  `GET /segments/me`: the customer's active segments, assigned directly and
  inherited through their IAM groups — including groups bound to the customer's
  current legal entity, so the result can change when a B2B customer switches
  company. `client.segments.groups.{list, search, get, assign, remove}` manage the
  new IAM group assignments (service token by default). Only groups with
  `userType: "CUSTOMER"` can be assigned, and `assign` resolves to nothing because
  the upsert's `201`/`204` carry no body.
  
  **Import service.** `client.imports.getStreamOrder(configId)` returns the
  computed run order (stream names) and each stream's prerequisites.
  `client.imports.listRunDiagnostics(runId, { kind, streamId, limit })` and
  `downloadRunDiagnosticsCsv(...)` return the rows behind a run's `duplicateKeys`
  and `unresolvedParents` counters — a capped sample, not the full set.
  `triggerRun` accepts `streamIds` to run a subset (ids, not names).
  
  **AI attachment reuse.** `client.ai.reuseAttachment` now resolves to the
  attachment `{ id, sessionId }` instead of `undefined`, and `opts.sessionId` is
  optional: since 2026-09-25 the service answers `200` with a body and opens a new
  session when the `session-id` header is absent. Existing calls keep compiling.
  
  Type changes that follow upstream without a new method: `ImportStream` loses
  `targetDeleteSubscriptionEnabled` and `onTargetReappear` and gains
  `deleteConfig` (the Import Service is preview, which the SDK documents as
  allowed to change without a major); AI logs gain `promptTokens` /
  `completionTokens`; `handOff` on agent responses is deprecated.
  
  Not exposed yet: the cursor pagination Emporix added to AI logs and jobs — those
  facades return arrays, so the cursor headers are dropped.
  
  `docs/ai.md` also stops showing `chat({ …, sessionId } as never)` for an
  attachment chat. The chat body has no `sessionId`; the session travels as the
  `session-id` header, which only `chatStream` can send today.

### Patch Changes

- [#345](https://github.com/viuteam/emporix-sdk/pull/345) [`4e706dd`](https://github.com/viuteam/emporix-sdk/commit/4e706ddad0dedb17ea17f1d9b1a7d2ec65d1a02c) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service,import-service

## 3.6.0

### Minor Changes

- [#335](https://github.com/viuteam/emporix-sdk/pull/335) [`a2e1e96`](https://github.com/viuteam/emporix-sdk/commit/a2e1e96e706265176b37b8355cd6a6213588e8ef) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add media.patch and ai.reuseAttachment, and document the product mixin merge
  
  Two endpoints Emporix changed on 2026-09-10, plus one undocumented contract that
  turned up in the same sync.
  
  - `client.media.patch(assetId, ops)` — the new `PATCH /media/{tenant}/assets/{assetId}`,
    an RFC-6902 op-array (`add`/`remove`/`replace`), resolving on `204`. This is the
    only way to change a `BLOB` asset's metadata **without re-uploading the file**:
    `update(assetId, { kind: "blob", … })` always replaces the bytes. Append to an
    array with a path ending in `/-` — `{ op: "add", path: "/refIds/-", value }`
    keeps the existing entries, while `/refIds` without the suffix replaces them
    all. `type` and `access` stay immutable, and a stale `metadata.version` still
    gets a `409`.
  - `client.ai.reuseAttachment(agentId, attachmentId, { sessionId })` — the
    attachments endpoint now takes either a file or the id of an attachment already
    in the session, and **exactly one of the two**; both or neither is a `400`. A
    separate method rather than an overload, because the two branches disagree on
    more than the input: the upload answers `201` with `{ id, sessionId }` while the
    reuse answers `204` and returns nothing, and `session-id` is optional on the
    upload but required on the reuse — the attachment id is resolved inside that
    session, so omitting it cannot succeed.
  
  `AGENT` joined the media reference types (`RefId.type`), which links a `PRIVATE`
  asset to an AI agent. Nothing was needed for it — `AssetRefId` aliases the
  generated type, so it arrived with the sync.
  
  **The product service also drifted, with no schema change and no changelog entry
  upstream**, and what it added is worth knowing because it is easy to get
  backwards: `products.update` (`PATCH`) **merges** mixins. An omitted mixin name
  stays on the product, sent fields merge recursively, and `null` stores `null`
  instead of deleting. There is therefore no way to delete a mixin through `PATCH`
  — that needs `products.replace` with `partial: false` and a complete document
  that omits the mixin from both `mixins` and `metadata.mixins`. And despite the
  verb, product `PATCH` is **not** a JSON-Patch endpoint; an op-array is rejected.
  Both are now in the JSDoc of the two methods.

## 3.5.0

### Minor Changes

- [#330](https://github.com/viuteam/emporix-sdk/pull/330) [`016e339`](https://github.com/viuteam/emporix-sdk/commit/016e339c21957504d0b1842fdfcc540c0d9afac1) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): forward sort on listReindexJobs and document the BATTERY_INCLUDED credential validation
  
  `client.indexing.listReindexJobs({ sort })` now reaches the service. The spec has
  declared `sort` on `GET /indexing/{tenant}/reindex-jobs` since the 2026-06-18
  baseline sync and 11 other services already expose it, so this was drift rather
  than a deliberate omission — the option existed nowhere in the SDK while every
  neighbouring list method had it.
  
  The rest is documentation for a behavioural change that arrived with the
  2026-09-06 spec sync ([#327](https://github.com/viuteam/emporix-sdk/pull/327))
  and added **no** new endpoints, which is why nothing in the facade had to move:
  on the `BATTERY_INCLUDED` provider every write validates the stored `indexName`
  and `writeKey` against the search backend before it takes effect.
  
  - credentials invalid → `400`, nothing written and no job created
  - validation temporarily unreachable → `502`, likewise nothing written
  
  That covers `createConfiguration`, `updateConfiguration`, `reindex`, and
  `createReindexJob` when `entityType` is `PRODUCT`. The practical consequence is
  in the JSDoc and in `docs/indexing.md` now: **a `400` from these calls is not
  necessarily a malformed body** — it may be the write key, and the two failures
  are indistinguishable from the request alone.
  
  `docs/indexing.md` also gained the reindex-jobs API it had been missing
  entirely: it documented only the deprecated `reindex()` (removal 2026-12-01),
  never `createReindexJob` / `listReindexJobs` / `getReindexJob`, so it pointed
  readers at the endpoint that is going away. It now also notes that every field
  on `ReindexJob` is optional in the spec, `id` included, so a returned job has to
  be narrowed before it can be polled.

### Patch Changes

- [#329](https://github.com/viuteam/emporix-sdk/pull/329) [`4ba3017`](https://github.com/viuteam/emporix-sdk/commit/4ba301702ad1396324c252df2a1bbc41762481cc) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: ai-service

## 3.4.2

### Patch Changes

- [#327](https://github.com/viuteam/emporix-sdk/pull/327) [`64020de`](https://github.com/viuteam/emporix-sdk/commit/64020deb9b8fd5ca38a111c7359bf25de77127f2) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: indexing-service

## 3.4.1

### Patch Changes

- [#325](https://github.com/viuteam/emporix-sdk/pull/325) [`10dc05f`](https://github.com/viuteam/emporix-sdk/commit/10dc05fb1faef990d45ff94615dfe745852165f9) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs
  
  Updated services: schema

## 3.4.0

### Minor Changes

- [#320](https://github.com/viuteam/emporix-sdk/pull/320) [`5ec1c0b`](https://github.com/viuteam/emporix-sdk/commit/5ec1c0b1876679d381a48a43b8571309224d7c3a) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add import deleteSchedule and document the new run fields

  Wraps the one operation Emporix added to the Import Service on 2026-09-01
  ([api-references#509](https://github.com/emporix/api-references/pull/509)) and
  documents the three request/response fields that came with it.
  - `client.imports.deleteSchedule(configId)` — remove a configuration's schedule
    so it runs only when triggered. **Idempotent, and deliberately not gated on
    the configuration existing**: removing a schedule that is not there resolves
    just the same, and unlike `setSchedule` the configuration need not still be
    around. That asymmetry is the point — a schedule left behind by a deleted
    configuration is precisely what needs removing. Resolves to `void` (`204`).

  The other additions needed no new code, because this package's facade types
  alias the generated ones — but they did need documenting, since none of them is
  discoverable from a type:
  - `triggerRun` accepts `sampleSize` (dry-run only, 1–100, default 25) and the
    run comes back with `dryRunSample`: the mapped records the import _would_ have
    written, so a mapping can be previewed without one. Absent on a normal run.
  - `triggerRun` accepts `origin`, free text naming _what_ asked for the run, and
    the run echoes it. `trigger` only records `MANUAL` or `SCHEDULED`, so without
    `origin` a dashboard click and an integration scenario are indistinguishable
    in the history. **Over 40 characters, or containing control characters, is
    rejected rather than shortened** — a truncated label in an audit trail is
    worse than a refused request.
  - `setSchedule` now documents `400` and `404`. The `400` names the six-field
    cron trap explicitly: the familiar five-field `"0 * * * *"` is not «hourly»,
    it is invalid — and the service used to store it and then silently never fire
    it. The SDK already required six fields, so this is now stated where the call
    is made rather than only on the type.

  `ImportRun`'s and `ImportRunInput`'s JSDoc were stale by one release and now
  name every field, including the `duplicateKeys` / `unresolvedParents` source-feed
  counters — a run can report `SUCCEEDED` with both non-zero, which is exactly why
  they are worth reading.

  With this the facade covers all 21 operations of the vendored spec.

### Patch Changes

- [#319](https://github.com/viuteam/emporix-sdk/pull/319) [`86d2f64`](https://github.com/viuteam/emporix-sdk/commit/86d2f64843980169ccb9c522f6f50184057c5f64) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: import-service

## 3.3.1

### Patch Changes

- [#317](https://github.com/viuteam/emporix-sdk/pull/317) [`f080b84`](https://github.com/viuteam/emporix-sdk/commit/f080b84d6dc9ccd97c596ba7f6c99619d49a849d) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service

## 3.3.0

### Minor Changes

- [#314](https://github.com/viuteam/emporix-sdk/pull/314) [`f877f94`](https://github.com/viuteam/emporix-sdk/commit/f877f949ffea4ccf5242ecea34bf9e0596bef4a5) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add the audit log (changelog) service

  Emporix's **Audit Logs (Changelog) Service** was never in the spec registry.
  It is now vendored, generated and wrapped as `client.auditLogs` — tenant-wide
  change history for platform entities: who changed what, when, and from which
  value to which.

  ```ts
  const page = await client.auditLogs.list({ q: `entity:order entityId:${orderId}` });
  for (const entry of page.items) {
    console.log(entry.at, entry.actor, entry.paths); // { status: { before, after } }
  }
  ```

  The whole upstream surface is **one paginated read**
  (`GET /changelog/{tenant}/changelogs`), so the facade is one method.

  **Service-account only**, on the `changelog.changelog_read` scope
  (`changelog.changelog_manage` also grants it). There is no customer or anonymous
  variant, so `@viu/emporix-sdk-react` and `@viu/emporix-sdk-angular` ship no
  bindings for it — call it from a server.

  Two behaviours the spec documents in prose rather than in its schema, and which
  the JSDoc and [`docs/audit-logs.md`](https://github.com/viuteam/emporix-sdk/blob/main/docs/audit-logs.md)
  now repeat where you will actually read them:
  - **The window defaults to the last 30 days.** A query with no conjunctive
    `occurredAt` lower bound gets a silent trailing 30-day window, so an
    unfiltered `list()` is «the last month», not «everything ever». An
    `occurredAt` that appears only inside an `OR` arm does not lift it.
  - **`entityId` requires `entity`.** Filtering by id alone is a `400`, not an
    empty page — and there is no path-based history endpoint, so scoping to one
    document means naming both in `q`.

  Paging is one-based and arrives in the response body rather than in
  `X-Total-Count` headers, so `AuditLogPage` carries `totalElements` and
  `totalPages` on top of the usual `PaginatedItems` shape — the same treatment
  `ImportPage` gets. `pageSize` maxes out at 100; the service answers a larger
  value with a `400` instead of clamping it.

  `q` is a plain `string` here, deliberately not a `QueryFor<E>` mixin filter: a
  `MixinFilter` targets an entity's own fields, and this endpoint indexes change
  metadata rather than the document.

  Upstream marks the service as preview — the contract may change without a major
  version bump, and nearly every field of an entry is optional in the spec.

## 3.2.1

### Patch Changes

- [#312](https://github.com/viuteam/emporix-sdk/pull/312) [`bd78d7b`](https://github.com/viuteam/emporix-sdk/commit/bd78d7bb77b22df12f32f9d9f6289058183cddb2) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: import-service

## 3.2.0

### Minor Changes

- [#311](https://github.com/viuteam/emporix-sdk/pull/311) [`93816b2`](https://github.com/viuteam/emporix-sdk/commit/93816b231b01babfbbf42704279bcd53809462fe) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): add the import analytics reads and failed-record retry

  Five operations Emporix added to the Import Service on 2026-08-26 ([changelog](https://developer.emporix.io/changelog#import-service-analytics-and-failed-record-retry)),
  all on the `importtool.import_trigger` scope the rest of that surface already uses:
  - `client.imports.stats(query?)` — aggregated analytics: totals, a time series,
    an error breakdown, per-stream health and stream changes. `sections` decides
    which the service computes, so name what you render.
  - `client.imports.listJobGroups()` — the dashboard's job groups, configurations
    with their runs grouped under them.
  - `client.imports.getHealthThresholds()` — the error rates above which a stream
    counts as degraded or failing in `stats`. Read-only; changing them needs
    `importtool.import_manage`.
  - `client.imports.getLicense()` — import limits and current consumption.
  - `client.imports.retryRun(runId)` — re-process only a run's failed records.

  **`retryRun` returns a new run**, not a mutated original: its `id` differs and
  `retry` is `true`. Poll it with `getRun` or follow it with `streamRun` exactly as
  you would a triggered run. Like `triggerRun` it is not retried on a 5xx — a POST
  that timed out may already have queued the retry.

  The types for all five had already arrived with the spec sync, so this is the
  facade catching up rather than new modelling. That is also why the gap was easy to
  miss: a sync PR looks like a types-only diff, and five operations sitting there
  without a wrapper show up in no diff at all.

  Nothing was needed for the seven endpoints the same release _changed_. This
  package's facade types are aliases of the generated ones, so the added response
  fields — `aiEnabled`, `version`, `healthThresholds`, `createdBy` on a config, and
  `retry` / `force` / `dryRun` on a run — were already reachable, as was `force` on
  `triggerRun`'s body. Only that body's JSDoc was stale and now names all three
  fields.

  Upstream still marks the whole Import Service as preview; every new method says
  so, like its neighbours.

## 3.1.1

### Patch Changes

- [#305](https://github.com/viuteam/emporix-sdk/pull/305) [`4dfeefc`](https://github.com/viuteam/emporix-sdk/commit/4dfeefcdab7fe9d6b41e31d9cee6f4763b8862f2) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service,import-service

## 3.1.0

### Minor Changes

- [#301](https://github.com/viuteam/emporix-sdk/pull/301) [`edf1e03`](https://github.com/viuteam/emporix-sdk/commit/edf1e03a3fc95c47023016de0ffeb1c12a9dd46e) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): move the query-key builder, customer-session store and browser storage backends into the core SDK

  `emporixKey`, `siteMeta`, `getCustomerSessionStore`, `createListenerSet` and the
  browser storage backends (`createMemoryStorage`, `createLocalStorage`,
  `createSessionStorage`, `createCookieStorage`, `fromWebStorage`) are now defined
  in `@viu/emporix-sdk` and re-exported from `@viu/emporix-sdk-react`.

  **No breaking change and no behaviour change.** Every existing import keeps
  working, and each moved symbol is the same object through both paths — asserted
  by identity, not deep equality, in `tests/agnostic-single-source.test.ts`,
  because a duplicated implementation would pass a `toEqual` check and then drift.
  The React suite passes unchanged: every file it touched became a re-export of
  the same object.

  This is the third instance of a move this repo has already made twice, for the
  same reason: `STORAGE_KEYS` and `EmporixStorage` went down so
  `@viu/emporix-sdk-next` could stop depending on the React bindings. These go
  down so an Angular binding can do the same. A cache-key builder duplicated per
  framework agrees on the day it is written and splits every cache entry in half
  thereafter.

  **The SDK stays DOM-free at the type level.** It compiles with `lib: ["ES2022"]`
  and no `"DOM"`, which is what keeps it runnable on Node, edge runtimes and
  workers. Rather than switch that guard off for all ~60 services to satisfy one
  file, `core/browser-storage.ts` reaches `localStorage`, `sessionStorage`,
  `document` and `location` through a narrowed `globalThis` — the pattern the
  localStorage availability check already used before the move.

  `scripts/check-treeshake.mjs` now also probes for `localStorage` and
  `document.cookie`, so a Node or edge consumer that never imports a browser
  backend provably does not pay for one. A `createEmporixClient`-only bundle is
  29.1 KB, unchanged by this move.

## 3.0.0

### Major Changes

- [#302](https://github.com/viuteam/emporix-sdk/pull/302) [`148e09a`](https://github.com/viuteam/emporix-sdk/commit/148e09a687ad1a33d2451e383527245e2c10333d) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): remove the SEPA Export service — upstream End of Life

  **Breaking: `client.sepaExport` and every `Sepa*` type are gone.**

  Emporix retired the SEPA Export Service. It was deprecated on 2026-05-25 with
  removal announced for 2026-08-24, and on that date the endpoints and the API
  reference were both taken down — see the
  [Emporix changelog](https://developer.emporix.io/changelog). The service's
  `@deprecated` marker in this SDK already carried that removal date.

  Nothing here could keep working: `GET /sepa-export/{tenant}/files/{id}`,
  `GET /sepa-export/{tenant}/jobs` and `POST /sepa-export/{tenant}/jobs` no longer
  exist. Keeping `client.sepaExport` would have shipped a facade that only ever
  answers 404 while looking like a working API, which is worse than removing it.

  Removed: the `sepaExport` client property, `SepaExportService`, its input and
  result types, the generated types, the vendored spec, the `"sepa-export"` logger
  channel and `docs/sepa-export.md`.

  **If you used it:** there is no replacement in the Emporix API. Export
  functionality has to come from somewhere other than this service.

  This also unblocks the `Emporix API Sync` workflow, which had been failing on
  every run since the takedown — `fetch-specs` requests each vendored spec and
  throws on a non-200, so one 404 stopped the whole sync. That fail-fast is
  deliberate and stays: a silently skipped spec would regenerate types without a
  service and nobody would notice.

## 2.38.1

### Patch Changes

- [#299](https://github.com/viuteam/emporix-sdk/pull/299) [`6d446df`](https://github.com/viuteam/emporix-sdk/commit/6d446dff17521e0124aca8a6a286ef3f46200bd6) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: site-settings-service

## 2.38.0

### Minor Changes

- [#294](https://github.com/viuteam/emporix-sdk/pull/294) [`ebf7e61`](https://github.com/viuteam/emporix-sdk/commit/ebf7e610f21c37e000e96fbe651902860bb0fce0) Thanks [@amnael1](https://github.com/amnael1)! - fix(sdk): send `Emporix-Tenant` on every request

  The tenant is already in the path of nearly every endpoint, so this header looks
  redundant. It is not: Emporix validates dashboard and IAM user tokens against it
  and answers **401** without it, even when `Authorization: Bearer …` is correct.

  Found while embedding the SDK in a Management Dashboard perspective. Every read
  and write failed with 401 despite a valid host-supplied token, and nothing in
  the request looked wrong — the header is simply absent from the SDK's
  `buildHeaders`, which is not a diagnosable symptom.

  `@emporix/api-calls`, the client library the Management Dashboard itself uses,
  sets the header whenever a tenant is known — it is an Emporix convention, not a
  dashboard-only quirk. So this is unconditional rather than opt-in: `HttpClient`
  emits it whenever `tenant` is set, and `createCore` always passes it. Every
  client built through `createEmporixClient` gets it.

  **Behaviour change for every consumer.** Storefront traffic now carries one
  extra header on each request. It is placed _before_ `RequestOptions.headers`, so
  a caller can still override it per request — the same escape hatch
  `Accept-Language` has. Only `Authorization` remains non-negotiable.

  `HttpClientOptions.tenant` is optional so a bare `new HttpClient(...)` stays
  constructible; the header is then omitted entirely, matching what
  `@emporix/api-calls` does with an empty tenant.

  Also covers `requestStream` — it shares `buildHeaders`. Token requests
  (`core/auth.ts`) are unaffected, as with `EmporixConfig.fetch`.

## 2.37.0

### Minor Changes

- [#292](https://github.com/viuteam/emporix-sdk/pull/292) [`6efa5b0`](https://github.com/viuteam/emporix-sdk/commit/6efa5b02ab213ab92a7b57edbd09845d1d017a6a) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): wrap the two operations an audit found unwrapped

  An operation-by-operation audit of all 44 vendored specs found the SDK covering
  every non-deprecated operation except two. Both are now wrapped:
  - **`client.customers.validateToken(auth)`** — `GET /customer/{tenant}/validateauthtoken`.
    Reports what a customer token carries: `scope`, `sessionId`, `email`,
    `legalEntityId`, `expires_in`. A check rather than a predicate — an invalid
    token answers `401`, which surfaces as `EmporixAuthError`. Useful when the
    token came from elsewhere (an SSO exchange, a Managed Dashboard host) and you
    need its scopes before deciding what to render.
  - **`client.iam.users.getGroup(userId, groupId, auth)`** —
    `GET /iam/{tenant}/users/{userId}/groups/{groupId}`. The collection read
    (`users.getGroups`) was already there; the item read was not, so a caller
    holding both ids had to page the collection to resolve one group.

  `SessionContextService`'s doc comment now states which operations it
  deliberately does **not** wrap and why: Emporix exposes the same four
  session-context operations addressed by an explicit session id, which lets a
  caller read and rewrite someone else's session. That is an administrative
  surface and does not belong on the object a storefront holds.

  No behaviour changes to existing methods.

### Patch Changes

- [#291](https://github.com/viuteam/emporix-sdk/pull/291) [`15e5f63`](https://github.com/viuteam/emporix-sdk/commit/15e5f63cd682bc528aad7ca9ae898e0249750a69) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service

## 2.36.1

### Patch Changes

- [#286](https://github.com/viuteam/emporix-sdk/pull/286) [`2d7e496`](https://github.com/viuteam/emporix-sdk/commit/2d7e496c64fc1df4ffe24db436ec10cc1c2ae4b4) Thanks [@amnael1](https://github.com/amnael1)! - chore(sdk): bump the type generator to @hey-api/openapi-ts 0.97.3

  Answers two Dependabot alerts on the codegen. Regenerated from the **same** vendored
  specs, so no Emporix API surface changes — only how the generator emits it: 88 files,
  +2051/-352.

  Two generated names disappear, both internal and neither reachable from the package
  root: `_Error` and `_Object` are now emitted under their real names, `Error` and
  `Object`. The bundler renames the collision away (`Object$1` in `dist/index.d.ts`), so
  nothing shadows the globals and no export list mentions either name. Every other
  exported name is unchanged; 102 are new.

  `jiti` is pinned to `2.6.1` in the root `pnpm.overrides` as part of this change.
  Bumping the generator pulls `jiti` to 2.7.0 through `c12`, which re-resolves every
  `vite`, `vitest` and `eslint` peer in the tree — and with that resolution the
  `packages/react` suite fails intermittently: 2 failures in 6 runs, against 0 in 9 runs
  without it. Pinning `jiti` restores 6 of 6. The pin is a quarantine, not a diagnosis:
  the underlying reason jiti 2.7.0 destabilises that suite is unknown and will need
  finding before the pin can go.

## 2.36.0

### Minor Changes

- [#278](https://github.com/viuteam/emporix-sdk/pull/278) [`9cb8b15`](https://github.com/viuteam/emporix-sdk/commit/9cb8b15d14a122e5a69a36a4c1d4cce7c1308c3f) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service

  Raised from `patch` to `minor` by hand: this sync reshapes the MCP server model
  rather than extending it, and a patch would not announce that.

  **`McpServerResponse` is now a union.** Emporix split the single managed-MCP-server
  shape into a custom and a dynamic variant:

  ```ts
  // before
  type McpServerResponse = BaseMcpServer & { … }
  // after
  type McpServerResponse = CustomMcpServerResponse | DynamicMcpServerResponse
  ```

  `McpServerRequest` splits the same way. Since `client.ai.mcpServers` is typed
  `AgenticCrudResource<McpServer, McpServerInput>` and `McpServer` aliases
  `McpServerResponse`, code that reads fields off a returned MCP server now has to
  narrow first. Nothing inside the SDK does, which is why the build stays green — the
  break lands in consumer code.

  Also in this sync:
  - `McpServerType` gains `'dynamic'` (was `'custom' | 'predefined'`).
  - `BaseMcpServer` and `CustomAgentMcpServerResponse` are gone, replaced by
    `BaseManagedMcpServer` and `AgentMcpServerResponse`.
  - `AgentMcpServersResponse` changes element type to `Array<AgentMcpServerResponse>`.
  - Eight new types describe MCP tool invocation: `McpToolRequest`/`Response`,
    `McpToolConfigRequest`/`Response`, `McpToolInvocationRequest`/`Response`,
    `McpToolInvocationMethod` and `McpToolInvocationArgsLocation`.

  No facade change: all 57 ai-service operations were already wrapped, and none of
  the removed type names appear outside the generated file.

### Patch Changes

- [#277](https://github.com/viuteam/emporix-sdk/pull/277) [`f2b5def`](https://github.com/viuteam/emporix-sdk/commit/f2b5def1f125725602ca461f3cdd6b6cb485795c) Thanks [@amnael1](https://github.com/amnael1)! - docs: correct three stale claims in the SDK README, add the missing mixins LICENSE

  Checked every verifiable claim in the sdk, react and mixins READMEs against the
  code. The react one was clean. Three things in the SDK README were wrong:
  - **`credentials.backend` was marked «(required)»**. It is not: `validateConfig`
    requires only that the `credentials` object exists, so `credentials: {}` is a
    legal credential-free client — which is exactly what `examples/md-module` does,
    where the Managed Dashboard host owns the token. The table now marks
    `credentials` itself as required and explains the empty case.
  - **`customerGroups` was described as «read-only for now»**. It has `addMember`
    and `removeMember`, and the React README already documented the
    `useAddGroupMember` / `useRemoveGroupMember` hooks for them — the two READMEs
    contradicted each other.
  - **`availability` was described as a read-only service** naming two of its nine
    methods. It has three reads defaulting to `anonymous` and six writes
    (`create`, `update`, `delete`, `bulkCreate`, `bulkUpdate`, `bulkDelete`)
    defaulting to `service`.

  The documented tenant pattern was also the one from the error message
  (`^[a-z][a-z0-9]+$`) rather than the one the code applies
  (`^[a-z][a-z0-9]{2,15}$`); the prose «3–16 chars» was already right.

  **`@viu/emporix-mixins` was shipping without a LICENSE file.** Its `files` array
  has listed `LICENSE` since the changelog-links change, and `package.json`
  declares `"license": "MIT"`, but the file itself never existed — so the published
  tarball carried no license text. Added, identical to the other three packages.
  Its README also gains the CI/npm badges and the Authors and License sections the
  others have.

## 2.35.0

### Minor Changes

- [#273](https://github.com/viuteam/emporix-sdk/pull/273) [`23406dc`](https://github.com/viuteam/emporix-sdk/commit/23406dc3b99bde255c3c01157f3ee6093bbc490a) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): expose the customer password-migration endpoints

  `client.customerAdmin` gains the four operations Emporix added to the Customer
  Service: `getPasswordMigrationRetention`, `configurePasswordMigrationRetention`
  and `deletePasswordMigrationRetention` for the retention window, plus
  `importCustomers` for the bulk import.

  Together they cover migrating customers off a legacy shop. Configure a retention
  window, import customers carrying `legacyAuth`, and each legacy password hash is
  replaced with an Emporix hash on that customer's first successful login. Without
  an active config the import is rejected — the order matters.

  `importCustomers` answers **207 Multi-Status**, so per-item failures arrive as
  data with their own `code` rather than throwing. Inspect every entry.

  All four need a service token with `customer.import_read` or
  `customer.import_manage`, so there are no React hooks — see `docs/customer-admin.md`.

### Patch Changes

- [#272](https://github.com/viuteam/emporix-sdk/pull/272) [`87552e7`](https://github.com/viuteam/emporix-sdk/commit/87552e72d5e2de7d1523c3664c49d3cd2f643214) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: customer-service

## 2.34.0

### Minor Changes

- [#269](https://github.com/viuteam/emporix-sdk/pull/269) [`1cc5094`](https://github.com/viuteam/emporix-sdk/commit/1cc5094f092529494c166fbf8e5a315adac127b2) Thanks [@amnael1](https://github.com/amnael1)! - Fix the JSON-Patch `op` enum for the Approval service. The upstream spec ships
  `ADD`/`REMOVE`/`REPLACE`, which the live API rejects with 400; `ApprovalPatch['op']`
  is now `'add' | 'remove' | 'replace'`. Callers that worked around the wrong type
  with a cast can drop it. Measured against tenant `viu` on 2026-08-18.

- [#269](https://github.com/viuteam/emporix-sdk/pull/269) [`c2e9993`](https://github.com/viuteam/emporix-sdk/commit/c2e999351b0ca99ae96b8615957cb2d168c2ee34) Thanks [@amnael1](https://github.com/amnael1)! - Add `approvalStatusPatch(status, approverComment?)`, which builds the JSON-Patch for
  an approval decision. It encodes two measured quirks: the op is lowercase, and the
  approver comment needs `add` rather than `replace` — `replace` on the absent
  `approverComment` field answers APPROVAL-400010 and, because PATCH is atomic, drops
  the status change with it.

- [#269](https://github.com/viuteam/emporix-sdk/pull/269) [`071cb9c`](https://github.com/viuteam/emporix-sdk/commit/071cb9c6022c3dc4cd1f99f114c208fc057344f1) Thanks [@amnael1](https://github.com/amnael1)! - Add `productYrn(tenant, productId)`, the inverse of `productIdFromYrn` and the form
  `carts.addItem` requires. Also notes in `productIdFromYrn` that approval resource
  items carry a bare product id rather than a YRN, so callers need the `itemId` fallback.

### Patch Changes

- [#269](https://github.com/viuteam/emporix-sdk/pull/269) [`ab8c607`](https://github.com/viuteam/emporix-sdk/commit/ab8c6078349738867877c3600f3ef52880c82439) Thanks [@amnael1](https://github.com/amnael1)! - Document measured Approval-service behaviour: `createApproval` consumes the cart
  (404 from the Cart API, not restored by decline or withdrawal), `checkPermitted`
  answers `true` for the approver as well as the requester, and the approver comment
  needs `add`. Also corrects the `useCreateApproval` example, which showed the payload
  nested under `resource` and omitted the mandatory `action`, `approver` and `details`.

- [#269](https://github.com/viuteam/emporix-sdk/pull/269) [`75bf3ef`](https://github.com/viuteam/emporix-sdk/commit/75bf3efae89dbcd19283dc9ac8f6cc609e72ee7b) Thanks [@amnael1](https://github.com/amnael1)! - Warn when `context` is passed at the top level of `EmporixConfig` instead of inside
  `credentials.storefront`. It was silently dropped, after which `matchByContext`
  returns an empty list with no error because the anonymous token carries no site,
  currency or country. `logger: false` is honoured as a request for silence.

## 2.33.5

### Patch Changes

- [#266](https://github.com/viuteam/emporix-sdk/pull/266) [`2f45aed`](https://github.com/viuteam/emporix-sdk/commit/2f45aede8dc3dec2e37a1a3ad53c573203d24375) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: schema,sequential-id

## 2.33.4

### Patch Changes

- [#263](https://github.com/viuteam/emporix-sdk/pull/263) [`bd8d963`](https://github.com/viuteam/emporix-sdk/commit/bd8d963b86f585791cae5bcc00de86c516168e86) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: webhook

## 2.33.3

### Patch Changes

- [#261](https://github.com/viuteam/emporix-sdk/pull/261) [`73f7c23`](https://github.com/viuteam/emporix-sdk/commit/73f7c23734110289d5383a56f53cc1cc7b078855) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service

## 2.33.2

### Patch Changes

- [#259](https://github.com/viuteam/emporix-sdk/pull/259) [`831c9a7`](https://github.com/viuteam/emporix-sdk/commit/831c9a795ae0a94a9b9509a83b5db8e453cfbc95) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service

## 2.33.1

### Patch Changes

- [#257](https://github.com/viuteam/emporix-sdk/pull/257) [`a333cb2`](https://github.com/viuteam/emporix-sdk/commit/a333cb2550d23a6431d12beb15caba3092158722) Thanks [@amnael1](https://github.com/amnael1)! - docs: link the changelog from every package README

  npmjs.com renders only a package's README — the registry has no changelog field
  at all, so there is nothing for the website to show. Each README now carries a
  Changelog section pointing at `CHANGELOG.md` on GitHub, at the copy inside the
  published tarball (served by unpkg), and at the per-version Releases.

  Published as a patch on purpose: npmjs.com shows the README of the _published_
  version, so a docs-only change that is never released never reaches the page.

  `@viu/emporix-mixins` also gains `README.md`, `CHANGELOG.md` and `LICENSE` in its
  `files` array. It listed only `dist`, and while npm ships a README and a LICENSE
  regardless, it does **not** ship a CHANGELOG — verified against the published
  tarball, which had no `CHANGELOG.md`. The link the new section adds would have
  been dead.

## 2.32.0

### Minor Changes

- [#252](https://github.com/viuteam/emporix-sdk/pull/252) [`27623a1`](https://github.com/viuteam/emporix-sdk/commit/27623a1dc14ebfc24b973fb71e75e0d99c9f6fe6) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): expose response headers to facades

  `HttpClient.requestWithMeta` returns the parsed body together with the response
  `Headers`, and `PaginatedItems` gains optional `totalCount`, `nextCursor` and
  `prevCursor`. Nothing surfaces them yet; this is the groundwork that lets the
  facades read Emporix's `X-Total-Count` and cursor headers at all.

  `RequestOptions.query` also widens to accept booleans, so a facade can pass one
  through instead of stringifying it at the call site.

- [#254](https://github.com/viuteam/emporix-sdk/pull/254) [`47570cd`](https://github.com/viuteam/emporix-sdk/commit/47570cdf2a5ab10bd17c385610367daef7aa73ee) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): opt into absolute match counts on the list facades

  Pass `totalCount: true` to any list facade to get `X-Total-Count` back as
  `page.totalCount`, and an exact `hasNextPage` instead of the page-size guess.
  Off by default: Emporix computes the count with a second query, so turning it
  on for every list would be a silent cost on every storefront.

  From React the four single-page list hooks accept the same flag — `useProducts`,
  `useProductSearch`, `useCategories`, `useCategorySearch`. It is part of the query
  key, so a totals request is never served a cached page without them. The
  `*Infinite` hooks do not offer it: `hasNextPage` already terminates them.

  Three facades deliberately keep the guess — `categories.productsIn`,
  `segments.listMyProducts` and `segments.listMyCategories`. They page over an
  assignments list and hydrate the hits in a second call, so a total there would
  count assignments rather than the items returned.

- [#253](https://github.com/viuteam/emporix-sdk/pull/253) [`4aa20c0`](https://github.com/viuteam/emporix-sdk/commit/4aa20c00e854adb4cbf54ce9714adf5bc26120b7) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): support cursor pagination on schema custom instances

  `listInstances` and `searchInstances` now declare `next` / `prev`, return the
  cursors the server sends back, and `searchInstances` finally forwards
  `pageNumber`, `pageSize` and `sort` — it forwarded none of them and always
  claimed `hasNextPage: false`, so a search could only ever return the server's
  default first page. New `listAllInstances` iterates a whole type by cursor.

  Note: `searchInstances` gained a third `query` parameter, so a positional `auth`
  argument moves to fourth.

### Patch Changes

- [#250](https://github.com/viuteam/emporix-sdk/pull/250) [`9094d8e`](https://github.com/viuteam/emporix-sdk/commit/9094d8e447b45644f5c46f765efd8dfc77cc44a7) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: schema

## 2.31.1

### Patch Changes

- [#227](https://github.com/viuteam/emporix-sdk/pull/227) [`208f45a`](https://github.com/viuteam/emporix-sdk/commit/208f45a7b36519979d80f74b075c64bafb245919) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: import-service

## 2.31.0

### Minor Changes

- [#216](https://github.com/viuteam/emporix-sdk/pull/216) [`ca45e50`](https://github.com/viuteam/emporix-sdk/commit/ca45e50bf79ab7d72c51c0687f383bffeecfcf6d) Thanks [@amnael1](https://github.com/amnael1)! - `@viu/emporix-sdk-next` no longer depends on `@viu/emporix-sdk-react`. The peer
  dependency is gone, and the built package contains zero imports of it.

  A server-first Next app therefore installs **three** packages instead of four,
  and with them no React and no `@tanstack/react-query` — both are peers of the
  React bindings, and neither has anything to do with a mode where the browser makes
  no Emporix calls at all.

  What moved to `@viu/emporix-sdk` (`core/session-storage.ts`), completing the step
  that started with `STORAGE_KEYS`:

  | Export                                                        | Was                                                     |
  | ------------------------------------------------------------- | ------------------------------------------------------- |
  | `EmporixStorage`, `TokenStorage`, `PersistedAnonymousSession` | the session-persistence contract                        |
  | `parseAnonymousSession`                                       | parses a stored anonymous session                       |
  | `createCookieBackedStorage`, `CookieIo`                       | the whole key-to-accessor mapping                       |
  | `createServerStorage`, `ServerCookieJar`                      | an `EmporixStorage` over any cookie jar                 |
  | `serverAuth`                                                  | customer context when a token is stored, else anonymous |

  None of it imports React — `createServerStorage` fits Next, Remix, SvelteKit,
  Nitro or a plain Node handler, and it was only ever in the React package because
  that is where the browser backends live. Those stay: `createMemoryStorage`,
  `createLocalStorage`, `createSessionStorage`, `createCookieStorage` and the
  `subscribeAll` listener set are genuinely browser concerns.

  **Nothing to change in your code.** `@viu/emporix-sdk-react` re-exports every
  moved name from `./storage` and `/ssr`, with one definition only. One type is now
  derived rather than re-declared: `PersistedAnonymousSession` is
  `Pick<StoredAnonymousSession, "refreshToken" | "sessionId">`, which is what it
  always was in practice — the browser adapters deliberately persist only those two
  fields, while a server store may also keep the access token.

- [#215](https://github.com/viuteam/emporix-sdk/pull/215) [`e9d019d`](https://github.com/viuteam/emporix-sdk/commit/e9d019d4a5bf3238311dab11e5fb856ce5689004) Thanks [@amnael1](https://github.com/amnael1)! - Move the eight session keys into the core SDK: `STORAGE_KEYS` and
  `EmporixStorageKey` are now exported from `@viu/emporix-sdk`.

  They were never a React concern. The same eight strings are cookie names in a
  Next `proxy.ts`, Web Storage keys in a browser adapter, and record fields in a
  server-side session store — but they lived in `@viu/emporix-sdk-react`, which is
  why `@viu/emporix-sdk-next` depended on the React bindings to name a cookie. Six
  of the seven files in that package imported nothing else from it.

  Nothing to change in your code. `@viu/emporix-sdk-react` re-exports both from
  `./storage` and `/ssr`, and `@viu/emporix-sdk-next` still re-exports
  `STORAGE_KEYS` from `/session`. There is exactly one definition, and a test
  asserts object identity across all three paths — a copy would be the one drift
  that silently breaks a session by writing a cookie under one name and reading it
  under another.

  Measured on the built output: `@viu/emporix-sdk-next` reached for
  `@viu/emporix-sdk-react` in seven places before, and now does so in one —
  `server-session.ts`, for `createServerStorage`, `serverAuth` and the
  `EmporixStorage` type. Removing that last one (and the peer dependency with it) is
  a follow-up, because it touches a public signature.

## 2.30.0

### Minor Changes

- [#211](https://github.com/viuteam/emporix-sdk/pull/211) [`9c87fa4`](https://github.com/viuteam/emporix-sdk/commit/9c87fa478368c74503f0f0b2f61b8a7b8e4a7631) Thanks [@amnael1](https://github.com/amnael1)! - Stop spending one Emporix token call per guest request.

  `AnonymousSessionStore` may now carry the anonymous **access** token and its
  expiry (`StoredAnonymousSession`: `{ refreshToken, sessionId, accessToken?,
expiresAt? }`), and `@viu/emporix-sdk-next` persists both in its httpOnly
  session cookie. A server-side guest client lives for exactly one request, so its
  in-memory token cache is always empty — before this, every single request redeemed
  the refresh token for a token the guest already held. Emporix bills per API call,
  and an anonymous token is valid for 3599 seconds on the `viu` tenant.

  Measured with a request-counting stub, guest path, one business call per request:

  |                                          | before      | after   |
  | ---------------------------------------- | ----------- | ------- |
  | first request of a session               | 1 login     | 1 login |
  | every later request                      | 1 refresh   | **0**   |
  | four `withEmporixSession` in one request | 4 refreshes | **0**   |

  A logged-in customer already cost zero token calls and still does —
  `auth.customer(token)` is passed straight through and no anonymous token is ever
  minted for them.

  Both fields are optional and the two hosts choose oppositely on purpose: the
  React storage adapters keep persisting **only** `{ refreshToken, sessionId }`,
  because a browser client is long-lived and holds the token in memory anyway, so
  writing it to `localStorage` would only expose a bearer token to JavaScript. A
  test pins that.

  `accessToken` counts only together with a future `expiresAt` — either alone is
  treated as «no token», so a truncated or hand-edited record cannot make the SDK
  send an empty bearer token. A stored token that the tenant revoked early, or one
  an out-of-sync clock made look valid, comes back as a 401 that `HttpClient`
  answers with `expireAnonymous()` plus one retry; the `sessionId` survives, so the
  guest keeps their cart. Existing sessions keep working: a cookie written before
  this release simply has neither field and refreshes exactly as it did.

### Patch Changes

- [#210](https://github.com/viuteam/emporix-sdk/pull/210) [`f0592aa`](https://github.com/viuteam/emporix-sdk/commit/f0592aa34ea639cd9a273f60c4e20d03aa70a306) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service,schema

## 2.29.0

### Minor Changes

- [#208](https://github.com/viuteam/emporix-sdk/pull/208) [`b58ca35`](https://github.com/viuteam/emporix-sdk/commit/b58ca35230b08db1c42f1e58874f8ea2d82684da) Thanks [@amnael1](https://github.com/amnael1)! - Add `client.imports` — bindings for the Emporix Import Service
  (`/importtool/{tenant}/…`), covering all 15 operations of the new spec: import
  configurations and streams, cron schedules, run control, run errors, and the
  imported records.

  Server-side only: every operation needs the service token with the
  `importtool.import_trigger` scope. There is no customer or anonymous variant,
  which is why `@viu/emporix-sdk-react` ships no hooks for it — a hook would mean
  a client-credentials secret in the browser bundle. Full guide in
  [`docs/import.md`](https://github.com/viuteam/emporix-sdk/blob/main/docs/import.md).

  Three shapes worth knowing before you call it:
  - `getSchedule(configId)` resolves to `null`, not a throw, when no schedule is
    configured — the service answers `204`, so an unscheduled configuration is a
    normal result.
  - The four paginated methods return `ImportPage<T>`, which is `PaginatedItems<T>`
    plus `totalElements` / `totalPages`. This is the first paginated SDK surface
    where `hasNextPage` is exact rather than guessed from `items.length ===
pageSize`, and the reported `pageNumber` / `pageSize` echo what the service
    used, because it clamps `size`. The facade stays one-based.
  - `streamRun(runId)` yields a discriminated union
    (`snapshot` / `stream` / `run` / `unknown`) over Server-Sent Events. The
    `unknown` arm is deliberate: the service is in preview, so a new event name or
    an unreadable payload must neither abort a running import nor vanish silently.

  Upstream marks all 15 operations as preview and makes nearly every response field
  optional. The tests pin URL, method, query, body and auth kind; the response
  shapes come from the spec and have not been seen on the wire — verifying them
  needs a service account with the import scope, which this repo has no credentials
  for.

## 2.28.2

### Patch Changes

- [#206](https://github.com/viuteam/emporix-sdk/pull/206) [`2ec8094`](https://github.com/viuteam/emporix-sdk/commit/2ec8094835c195b13f1139a37cd70cbddd6c9a85) Thanks [@amnael1](https://github.com/amnael1)! - `categories.tree()` and `useCategoryTree()` now return `CategoryNode[]` instead of
  `Category[]`.

  The declared type was factually wrong. `/category-trees` answers with the
  generated `CategoryTree` shape — measured against a live tenant on 2026-08-04,
  every node carried `subcategories` or nothing, and none carried `parentId`:

  |                                 | `parentId` | `subcategories` |
  | ------------------------------- | ---------- | --------------- |
  | `Category`                      | yes        | no              |
  | `CategoryTree` / `CategoryNode` | no         | yes             |

  So a tree node's children were invisible to consumers without a cast, while
  `node.parentId` compiled and was always `undefined`. Type-only change, no runtime
  difference — but code that read `parentId` off a tree node will now fail to
  compile, which is the point.

  `useCategoryTree` carried the same wrong type through to React consumers and is
  corrected with it. `packages/react` typechecking is what surfaced it.

  The doc comment on `tree()` also pointed readers to `subcategories()` for drilling
  down. Both methods read `/categories/{id}/assignments` and differ only in the
  `ref.type` they keep — `subcategories()` keeps `"CATEGORY"`, `productsIn()` keeps
  `"PRODUCT"`. On the tenant this was measured on, the `"CATEGORY"` filter answered
  empty for every category because the hierarchy lives in the trees instead, and
  `childCategories()` (which hits `/categories/{id}/subcategories`) answers **404**
  for a tree root. The children are inline in `subcategories`, and the comment now
  says so.

## 2.28.1

### Patch Changes

- [#199](https://github.com/viuteam/emporix-sdk/pull/199) [`5836902`](https://github.com/viuteam/emporix-sdk/commit/58369024a1446bf4213f36403467808fbb371cdd) Thanks [@amnael1](https://github.com/amnael1)! - `products.searchByName` no longer 400s on text a shopper actually types.

  It escaped regex metacharacters, which is right for the regex but not enough for
  the filter: Emporix parses the `q` DSL's own structure first, so an **escaped**
  paren is still an unbalanced paren to it. `searchByName("Access (")` came back as

  ```
  400 Missing closing parenthesis in value '(~Access \()' of key 'name'
  ```

  Any search box wired to this crashed on an opening bracket.

  `(`, `)` and `"` are now **removed** rather than escaped — measured against a live
  tenant on 2026-08-03, those three are the only metacharacters that break this way;
  every other one survives escaping and stays escaped.

  Two details that follow from it:
  - Removed brackets become a **space**, then runs of whitespace collapse. Dropping
    them outright would turn `Access(JIT)` into one run-together word, and leaving a
    double space behind would put two _literal_ spaces in the regex — matching
    nothing.
  - A query made only of those characters leaves nothing to search for and returns
    an **empty page without a request**, because `name:(~)` is itself a 400.

  The escaping behaviour for every other character is unchanged, and one existing
  test that asserted `name:(~a\.b\*\(c\))` was updated — it encoded the bug.

## 2.28.0

### Minor Changes

- [#195](https://github.com/viuteam/emporix-sdk/pull/195) [`bda9663`](https://github.com/viuteam/emporix-sdk/commit/bda9663040b3d6c8c33743ced6a3df4b79c81ddb) Thanks [@amnael1](https://github.com/amnael1)! - Export `resolveZone` and `pickFee` alongside the shipping service, plus the
  `ShippingFee` type they use.

  Both are pure functions — no client, no request — lifted verbatim from the
  storefront demo, where they had no test coverage. They now have ten tests,
  including the `<=` boundary that decides whether a cart total exactly meeting a
  free-shipping threshold gets free shipping.
  - `resolveZone(zones, country)` — the zone whose `shipTo` covers the country,
    else the default zone, else the first.
  - `pickFee(fees, cartTotal)` — the highest `minOrderValue` at or below the
    total, else the first fee.

  The fee type is exported as `ShippingFee` rather than `Fee`, because the Fee
  service already owns that name at the package root.

## 2.26.0

### Patch Changes

- [#184](https://github.com/viuteam/emporix-sdk/pull/184) [`3f81681`](https://github.com/viuteam/emporix-sdk/commit/3f816818d444d9b874044f1fae7b9e82d48679b1) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service,indexing-service

## 2.25.0

### Minor Changes

- [#185](https://github.com/viuteam/emporix-sdk/pull/185) [`893d8b1`](https://github.com/viuteam/emporix-sdk/commit/893d8b191f186d7c439b609b295e190aa3ba2ee5) Thanks [@amnael1](https://github.com/amnael1)! - `EmporixConfig.fetch` — replace the global `fetch` used for API requests.

  ```ts
  const sdk = new EmporixClient({ tenant, credentials, fetch: myFetch });
  ```

  Useful for tracing, test doubles, custom retry policies, and framework-level
  caching (`@viu/emporix-sdk-next` uses it to attach Next cache tags).

  Client-level rather than per-request: the 596 `http.request` call sites in
  `services/` each build their own `RequestOptions` literal, so a per-request
  `fetchOptions` field would reach none of them.

  Token requests and SSE deliberately keep using the global `fetch`: a cached
  token response would be a security defect, and caching an event stream is
  meaningless. Both are therefore structurally uncacheable, not merely uncached by
  convention.

## 2.23.0

### Minor Changes

- [#172](https://github.com/viuteam/emporix-sdk/pull/172) [`3761f0f`](https://github.com/viuteam/emporix-sdk/commit/3761f0fd7f0eace3dd0dfa30fb76811c484dd7ee) Thanks [@amnael1](https://github.com/amnael1)! - Add availability admin operations to `client.availability`: `listForSite`
  (paginated per-site listing), per-product `create`/`update`/`delete`, and
  `bulkCreate`/`bulkUpdate`/`bulkDelete` (207 Multi-Status — inspect each entry;
  the bulk delete carries a body). Writes default to service auth. The bulk
  methods accept `{ vendorId }`, sent as the `vendor-id` header — note the OpenAPI
  schema spells it `venodr-id`, an apparent upstream typo, and the corrected name
  is not yet verified against the live API. The deprecated location-management
  endpoints remain unwrapped, and the existing reads are unchanged.

- [#176](https://github.com/viuteam/emporix-sdk/pull/176) [`6f3b296`](https://github.com/viuteam/emporix-sdk/commit/6f3b296ca3c4e81a62459fab82fbd33af6feb7a3) Thanks [@amnael1](https://github.com/amnael1)! - Fix `carts.setShippingAddress` and `carts.setBillingAddress`, which called
  `/carts/{id}/shipping-address` and `/carts/{id}/billing-address` — paths that do
  not exist and returned 404 on every call (verified against a live tenant). Cart
  addresses are set through `PUT /carts/{id}` with an `addresses` array. Because
  that array is a full replace — sending one type leaves the other as an empty
  stub — both methods now read the cart, merge in the new address, write, and
  return the re-fetched cart. Their signatures are unchanged.

  Adds `carts.setAddresses(cartId, { shipping, billing }, auth)` for setting both
  in a single request, skipping the read. Note it **replaces** the address set: an
  omitted type is cleared.

- [#167](https://github.com/viuteam/emporix-sdk/pull/167) [`3b7f63a`](https://github.com/viuteam/emporix-sdk/commit/3b7f63afe0264adcf0655694440732fc923b63db) Thanks [@amnael1](https://github.com/amnael1)! - Add the remaining cart operations to `client.carts`: backend `search` (POST
  `/carts/search`), `delete`, and `update` (which take an unguarded auth so a
  service token can manage any cart), plus storefront `getItem`, `listDiscounts`,
  `removeAllDiscounts`, `removeDiscountByIndex`, and `getDeliveryRestrictions`
  (which keep the customer/anonymous guard). Mutating ops re-fetch and return the
  updated `Cart` (`delete` returns void). Existing cart methods are unchanged.

- [#166](https://github.com/viuteam/emporix-sdk/pull/166) [`3c058d0`](https://github.com/viuteam/emporix-sdk/commit/3c058d0786132b0ff6281ab39d5f584943c6bf70) Thanks [@amnael1](https://github.com/amnael1)! - Add category admin CRUD to `client.categories`: core writes
  (`create`/`update`/`patch`/`delete`), POST-body search (`searchByQuery`,
  `searchTrees`), and a `categories.assignments` sub-resource — `list`,
  `create`, `bulkCreate`, `remove`, `removeAll`, reference-based
  `upsertByReference`/`removeByReference`/`bulkUpsertByReference`, and
  tenant-wide `listCategoriesByReference`/`removeAllByReference`. Writes default
  to service auth (overridable). The existing storefront reads are unchanged.

- [#162](https://github.com/viuteam/emporix-sdk/pull/162) [`7a4b4a5`](https://github.com/viuteam/emporix-sdk/commit/7a4b4a552ad3c49c08b1b3b9dc057f6d57ef7fb2) Thanks [@amnael1](https://github.com/amnael1)! - Add `client.iam` — a CRUD facade for the current IAM admin surface: `iam.users`
  (list/create/get/getMe/update/delete + group/scope/access-control reads),
  `iam.groups` (CRUD + membership + access-controls), `iam.accessControls`
  (list/get/upsert/delete), `iam.scopes` (list/get/upsertCustom/deleteCustom).
  Every method takes a required `auth`. `client.customerGroups` now delegates its
  list/add operations to `iam.groups` (public API unchanged). The deprecated
  legacy-RBAC model (roles/permissions/resources/templates) is not wrapped.

- [#168](https://github.com/viuteam/emporix-sdk/pull/168) [`81a9b82`](https://github.com/viuteam/emporix-sdk/commit/81a9b826ffad4bdc1fe2b5a8a008e33d77873df2) Thanks [@amnael1](https://github.com/amnael1)! - Complete the order-v2 admin surface. `client.salesOrders` gains `list`,
  `search`, `create`, `replace` (PUT full-replace, alongside the existing `update`
  PATCH), `delete`, `listTransitions`, `transition`, `listHistoricalTransitions`,
  `calculate`, `updateEntries`, and `split`. `client.orders` gains the B2B reads
  `listForLegalEntity` and `getForLegalEntity`. All sales-order admin methods take
  a required (service-token) auth; the legal-entity reads take a required customer
  auth. Existing order methods are unchanged.

- [#171](https://github.com/viuteam/emporix-sdk/pull/171) [`e10181b`](https://github.com/viuteam/emporix-sdk/commit/e10181b9839c4129b6f5ae782de6093e76958772) Thanks [@amnael1](https://github.com/amnael1)! - Add the payment admin surface to `client.payments`. New `payments.modes`
  sub-resource for payment-mode configuration (`list`/`get`/`create`/`update`/`delete`
  against `/paymentmodes/config`), and new `payments.transactions` sub-resource for
  the backend lifecycle: `list`, `get`, `authorize` (backend counterpart of the
  storefront `authorize`), `capture`, `refund`, and `cancel`. All new methods
  default to service auth. Note that these endpoints report business failures in
  the 200 response body (`successful: false`), not as HTTP errors. The existing
  storefront methods are unchanged.

- [#164](https://github.com/viuteam/emporix-sdk/pull/164) [`ac816f4`](https://github.com/viuteam/emporix-sdk/commit/ac816f431d33433e2d974325e258ded1078fb4bf) Thanks [@amnael1](https://github.com/amnael1)! - Add price admin CRUD to `client.prices`: flat prices
  (`create`/`list`/`get`/`upsert`/`delete`/`search`/`bulkCreate`/`bulkUpsert`),
  `prices.models` (price models CRUD), and `prices.lists` (price-list CRUD +
  search + nested price-list prices incl. bulk create/upsert/delete). Every admin
  method defaults to `service` auth (override allowed). The existing `match*`
  methods are unchanged.

- [#170](https://github.com/viuteam/emporix-sdk/pull/170) [`ea68a89`](https://github.com/viuteam/emporix-sdk/commit/ea68a89e4bff3f7c5cd713b9b7804b1714a548c0) Thanks [@amnael1](https://github.com/amnael1)! - Add product admin writes to `client.products`: `create`, `update` (PATCH),
  `replace` (PUT, with an optional `partial` flag), `delete` (with `force`),
  `bulkCreate`/`bulkUpdate` (207 Multi-Status — inspect each entry), the
  dynamic-variant recalculation group (`recalculate`, `listRecalculationJobs`,
  `getRecalculationJob`), and a `products.templates` sub-resource
  (`list`/`get`/`create`/`update`/`delete`). Writes default to service auth and
  expose the endpoints' query flags (`skipVariantGeneration`, `doIndex`,
  `skipRelatedItemsValidation`); the existing catalog reads are unchanged.

- [#175](https://github.com/viuteam/emporix-sdk/pull/175) [`9cb253b`](https://github.com/viuteam/emporix-sdk/commit/9cb253b2ffea1709cfedbc24e749f964f65b9cc3) Thanks [@amnael1](https://github.com/amnael1)! - Close the last API-coverage gaps. `client.companies` gains `search` (POST
  `/legal-entities/search`) and `parentHierarchy`; `client.contacts` gains `get`.
  `client.fees` gains `deleteProductFee` (removing a single fee from a product,
  next to the existing `deleteProductFees` which clears all) plus
  `searchItemFeesByProductId` and `searchItemFeesByProductIds` — note these two
  search bodies are asymmetric upstream (`siteCodes: string[]` vs a single
  `siteCode`, and `productIds` as a comma-separated string), which the SDK mirrors
  verbatim. `client.tenantConfig` gains `listGlobal` and `client.clientConfig`
  gains `listClients`. Every service keeps its existing auth convention.

- [#174](https://github.com/viuteam/emporix-sdk/pull/174) [`58243bb`](https://github.com/viuteam/emporix-sdk/commit/58243bb31e4aca4110d57225c91e1b221d6f29bd) Thanks [@amnael1](https://github.com/amnael1)! - Complete the schema-service coverage in `client.schema`. New `schema.references`
  sub-resource (`list`/`get`/`create`/`update`/`delete`) — create and update are
  `multipart/form-data` uploads whose `file` part accepts a `Blob` or a plain
  object (serialized to JSON). New instance bulk methods `bulkCreateInstances`,
  `bulkUpsertInstances` and `bulkDeleteInstances` alongside the existing
  `bulkPatchInstances`, plus `exportCustomEntities` / `importCustomEntities`.
  Note: the OpenAPI schema declares no request body for the bulk delete, but its
  description mandates an array of ids — the SDK follows the description and sends
  one. All methods keep the service's service-token default.

- [#165](https://github.com/viuteam/emporix-sdk/pull/165) [`3a3c611`](https://github.com/viuteam/emporix-sdk/commit/3a3c61123674a523f30982b944b1f04b80d2cc58) Thanks [@amnael1](https://github.com/amnael1)! - Add customer-segment admin CRUD to `client.segments`: segment core
  (`create`/`search`/`update`/`patch`/`delete`/`match` + `bulkCreate`/`bulkUpdate`/`bulkDelete`),
  `segments.customers` (list/search + B2C & B2B assign/remove + bulk), and
  `segments.items` (search + assign/remove per PRODUCT/CATEGORY + bulk). Every
  admin method defaults to `service` auth (override allowed). The existing
  storefront read methods are unchanged.

- [#173](https://github.com/viuteam/emporix-sdk/pull/173) [`9a2ddfe`](https://github.com/viuteam/emporix-sdk/commit/9a2ddfe7d66b2eabdb056c99b81f4dad412a9082) Thanks [@amnael1](https://github.com/amnael1)! - Add site-settings admin operations to `client.sites`: `create`, `update`
  (PATCH), `replace` (PUT, with an optional `expand` query), `delete`,
  `listCodes` (GET `/siteslist`), and a `sites.mixins` sub-resource
  (`list`/`get`/`create`/`update`/`replace`/`delete`). Writes default to service
  auth. `update`/`replace` return nothing — those endpoints respond 200 without a
  defined body, so re-read with `get(siteCode)` when the updated site is needed.
  The existing reads are unchanged.

### Patch Changes

- [#169](https://github.com/viuteam/emporix-sdk/pull/169) [`130811b`](https://github.com/viuteam/emporix-sdk/commit/130811b688bd93525964e680224528548af03644) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: schema

## 2.22.0

### Minor Changes

- [#160](https://github.com/viuteam/emporix-sdk/pull/160) [`7a63559`](https://github.com/viuteam/emporix-sdk/commit/7a635592f7233dc35f35502538d6695d428897cf) Thanks [@amnael1](https://github.com/amnael1)! - Add storefront-facing facade methods and matching React hooks. Additive and
  backward-compatible.
  - **Cart** — `carts.validate`, `listItems`, `refresh`, `changeSite`,
    `changeCurrency`, `updateItemsBatch` (state-changing ops re-fetch and return
    the updated cart). Hooks: `useCartValidation`, `useCartItems`, and
    `refresh`/`changeSite`/`changeCurrency`/`updateItemsBatch` on the
    `useCartMutations` bundle.
  - **Customer** — double opt-in (`confirmSignup`/`resendActivation`),
    login-email change (`changeEmail`/`confirmEmailChange`), and address
    `get`/`addTags`/`removeTags`. Hooks: `useConfirmSignup`,
    `useResendActivation`, `useChangeEmail`, `useConfirmEmailChange`,
    `useCustomerAddress`, `useAddAddressTags`, `useRemoveAddressTags`.
  - **Category** — `categories.parents`, `childCategories` (dedicated
    `/subcategories`), `getTree` (single tree by id). Hooks:
    `useCategoryParents`, `useChildCategories`, `useCategoryTreeById`.
  - **Payment** — `payments.getMode`, `initialize` (frontend, no scope). Hooks:
    `usePaymentMode`, `useInitializePayment`.
  - **Session context** — `sessionContext.addAttribute`/`removeAttribute`. Hooks:
    `useAddSessionAttribute`, `useRemoveSessionAttribute`.

## 2.21.0

### Minor Changes

- [#154](https://github.com/viuteam/emporix-sdk/pull/154) [`2c170d1`](https://github.com/viuteam/emporix-sdk/commit/2c170d182a2839bb39aba47a4075ee820195813a) Thanks [@amnael1](https://github.com/amnael1)! - Add full `AiService` parity with the ai-service API. New CRUD sub-resources
  `ai.tools`, `ai.mcpServers`, `ai.tokens`, `ai.oauths` (list/search/get/upsert/patch/delete);
  new resource groups `ai.jobs`, `ai.templates`, `ai.logs`, `ai.analytics`; and
  new methods `ai.listModels`, `ai.listCommerceEvents`, `ai.uploadAttachment`,
  `ai.exportAgents`, `ai.importAgents`.

- [#157](https://github.com/viuteam/emporix-sdk/pull/157) [`f7e9839`](https://github.com/viuteam/emporix-sdk/commit/f7e983928c3d91d3093c875a3fef5c15d59133c0) Thanks [@amnael1](https://github.com/amnael1)! - Add `client.invoices` (invoice-generation jobs) and `client.quotes` (B2B quotes
  CRUD + PDF + history, with a `client.quotes.reasons` config sub-resource),
  backed by the generated `invoice` / `quote` types. Quote-domain methods take a
  required `auth` argument (customer or admin token — quotes are never
  anonymous). The OAuth Service is intentionally not wrapped — its token grant is
  owned by the SDK auth core.

- [#156](https://github.com/viuteam/emporix-sdk/pull/156) [`61df99e`](https://github.com/viuteam/emporix-sdk/commit/61df99ec09be5ff69327a3f70b82be58b7c90d34) Thanks [@amnael1](https://github.com/amnael1)! - Derive `SiteService` and `SessionContextService` public types from the
  generated `site-settings-service` / `session-context` types. `Site` now
  inherits every generated field (shipping/payment/tax/assistedBuying/mixins/
  taxDeterminationBasedOn, richer address) while keeping `active`/`default`
  required; `SessionContext.sessionId` stays required and the ergonomic flat
  `patch({ …, version })` DX is unchanged. Note: `SessionContext.context` /
  `SessionContextPatch.context` are now the accurate nested map type
  (`Record<string, Record<string, unknown>>`) instead of `Record<string, unknown>`.

### Patch Changes

- [#151](https://github.com/viuteam/emporix-sdk/pull/151) [`7aa5fc9`](https://github.com/viuteam/emporix-sdk/commit/7aa5fc93c5ef6a83f7235b76e4e5ccc9bb545d33) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-service

- [#159](https://github.com/viuteam/emporix-sdk/pull/159) [`7a7c90c`](https://github.com/viuteam/emporix-sdk/commit/7a7c90c7d569988dfdce8ca84ea261d311a419e7) Thanks [@amnael1](https://github.com/amnael1)! - Fix four facade methods that targeted HTTP paths/methods the live Emporix API
  rejects (verified against the tenant). Signatures are unchanged.
  - `cart.applyCoupon` / `cart.removeCoupon` used `…/carts/{id}/coupons`, which
    returns 404 "No endpoint". Coupons are applied via the cart **discounts**
    endpoint: `applyCoupon` now `POST …/discounts` (coupon-code payload),
    `removeCoupon` now `DELETE …/discounts?codes=<code>`. Both re-fetch and return
    the updated cart.
  - `customer.changePassword` used `PUT …/password` (404). Now `POST …/password/change`.
  - `customer.confirmPasswordReset` used `POST …/password/reset/confirm` (404). Now
    `POST …/password/reset/update`.
  - `companies.update` / `contacts.update` / `locations.update` used `PATCH`, which
    the customer-management API rejects with 405 Method Not Allowed. Now `PUT`
    (upsert). Send the complete entity, as the server replaces the resource.

- [#155](https://github.com/viuteam/emporix-sdk/pull/155) [`c78ce7b`](https://github.com/viuteam/emporix-sdk/commit/c78ce7bb25c0208b02a4469904c56c38b11cc6cf) Thanks [@amnael1](https://github.com/amnael1)! - Register the five remaining Emporix OpenAPI specs that were missing from the
  fetch registry — `oauth-service`, `site-settings-service`, `invoice`, `quote`,
  `session-context` — so the SDK vendors and generates types for all 43 listed
  API services. Generated types only; no new service facades.

## 2.20.1

### Patch Changes

- [#149](https://github.com/viuteam/emporix-sdk/pull/149) [`7aed273`](https://github.com/viuteam/emporix-sdk/commit/7aed273c04af463edba7c749113d31c44eca6607) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: schema

## 2.20.0

### Minor Changes

- [#148](https://github.com/viuteam/emporix-sdk/pull/148) [`176d098`](https://github.com/viuteam/emporix-sdk/commit/176d09873362be9f63a0867a0d8b7393ba047841) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): expose new Emporix endpoints and add SSE streaming

  From the 2026-07 upstream sync:
  - `ai.chatStream(input, { sessionId })` — streaming agent chat over Server-Sent
    Events; yields each SSE `data` payload.
  - `ai.listConversations()` / `ai.searchConversations({ q })`.
  - `category.rebuildTree(rootCategoryId)`.
  - `schema.bulkPatchInstances(type, items)` — bulk PATCH (207 per-item results).
  - New core capability `HttpClient.requestStream` for `text/event-stream` responses.

### Patch Changes

- [#143](https://github.com/viuteam/emporix-sdk/pull/143) [`36b2a23`](https://github.com/viuteam/emporix-sdk/commit/36b2a2333eb8896ec37a6dff3750d5ee669d3f52) Thanks [@amnael1](https://github.com/amnael1)! - Add a daily GitHub Actions workflow that re-fetches the vendored Emporix OpenAPI specs, regenerates the SDK types, smoke-tests the bundle via `check:treeshake`, and opens/updates a single PR whenever the specs drift from upstream.

- [#147](https://github.com/viuteam/emporix-sdk/pull/147) [`49de856`](https://github.com/viuteam/emporix-sdk/commit/49de8562eac2b8a8f24c27828ac15441a39c9d21) Thanks [@viu-release-bot](https://github.com/apps/viu-release-bot)! - chore(sdk): sync generated types with upstream Emporix API specs

  Updated services: ai-rag-indexer,ai-service,cart,category,country-service,iam,indexing-service,media,order-v2,price,product,schema,webhook

## 2.19.0

### Minor Changes

- [#139](https://github.com/viuteam/emporix-sdk/pull/139) [`1b17743`](https://github.com/viuteam/emporix-sdk/commit/1b17743719e03146c1a66a8ebd3f02c25dd48590) Thanks [@amnael1](https://github.com/amnael1)! - Sync with the Emporix changelog (2026-06-18). New indexing reindex-jobs API:
  `indexing.createReindexJob`, `indexing.listReindexJobs`, `indexing.getReindexJob`
  (replacing the now-deprecated `indexing.reindex`). Deprecated `ragIndexer.reindex`
  (use `indexing.createReindexJob({ entityType: "PRODUCT", rag: true })`), the whole
  `SepaExportService` and `PickPackService`, and the deprecated approval price fields.
  Availability is now fetched + vendored through the codegen pipeline. Adds upstream
  version tracking: `specs/.sync-manifest.json` (written by `fetch-specs`) plus
  `docs/emporix-upstream-changelog.md`.

## 2.18.0

### Minor Changes

- [#137](https://github.com/viuteam/emporix-sdk/pull/137) [`9ef7c51`](https://github.com/viuteam/emporix-sdk/commit/9ef7c51d933d9b78be1880ce19d6f7312ffcd20e) Thanks [@amnael1](https://github.com/amnael1)! - Add a type-safe mixin filter builder. `@viu/emporix-mixins` now exports
  `mixinQuery`/`and`/`or`/`raw` to build Emporix `q` filters from generated
  `MixinDescriptor`s, with attribute names and value types checked at compile
  time and the entity carried through `MixinDescriptor<T, E>` / `MixinFilter<E>`.
  Localized attributes are supported via a `{ lang, ... }` operator.
  `products.search` and `useProductSearch` accept a built filter (or a raw
  string); a new `resolveQuery` normalizer enforces the `compoundLogicalQuery`
  (OR) capability gate per service.

- [#137](https://github.com/viuteam/emporix-sdk/pull/137) [`de6e8b8`](https://github.com/viuteam/emporix-sdk/commit/de6e8b8727c5150f9fe3df77820dd13b6cf37e24) Thanks [@amnael1](https://github.com/amnael1)! - Wire the mixin filter builder into more services. `categories.search`,
  `orders.listMine({ q })`, `customerAdmin.searchCustomers({ q })` and
  `vendor.searchVendors({ q })` now accept a built mixin filter (or a raw `q`
  string), each entity-gated via `QueryFor<E>` and routed through `resolveQuery`
  (all are non-compound, so `or()` filters are rejected). New React hooks:
  `useCategorySearch` and a `q` option on `useMyOrders`.

## 2.16.0

### Patch Changes

- [#134](https://github.com/viuteam/emporix-sdk/pull/134) [`f3f29aa`](https://github.com/viuteam/emporix-sdk/commit/f3f29aab5dd364d4ebaa5edf5ace524222dad6be) Thanks [@amnael1](https://github.com/amnael1)! - `client.payments.listPaymentModes` no longer requires a customer token. It now
  defaults to an anonymous context, matching the public frontend payment-modes
  endpoint (which needs a bearer token but no customer scope), so storefronts can
  list configured payment modes for guests as well as logged-in customers.

## 2.15.0

### Minor Changes

- [#129](https://github.com/viuteam/emporix-sdk/pull/129) [`05cf47c`](https://github.com/viuteam/emporix-sdk/commit/05cf47ca6f21dfb6e14b2bfdda2d88d11e55eaf9) Thanks [@amnael1](https://github.com/amnael1)! - add `createEmporixClient(config, services)` — a tree-shakeable, opt-in client factory that instantiates only the service classes you pass (e.g. `{ products: ProductService, carts: CartService }`), so bundlers drop every service you don't use. Service classes now carry static `channel`/`deps` metadata; `createCore(config)` exposes the shared infrastructure. `EmporixClient` is unchanged — it stays the batteries-included default that bundles everything — so this is purely additive.

## 2.14.0

### Minor Changes

- [#127](https://github.com/viuteam/emporix-sdk/pull/127) [`5769d9e`](https://github.com/viuteam/emporix-sdk/commit/5769d9e5e4a7fb9dc468968785c190c2f4fd8944) Thanks [@amnael1](https://github.com/amnael1)! - harden the HTTP and token layers: timeouts and connection failures now throw typed `EmporixTimeoutError`/`EmporixNetworkError` (previously raw `AbortError`/`TypeError` escaped the SDK's error taxonomy); the response body read is bounded by the timeout (a stalled stream no longer hangs forever); `timeouts.connectMs` is now actually enforced as the time-to-headers budget; `/oauth/token` and anonymous-login fetches are bounded by `timeouts.readMs` (one hung token call no longer blocks every request behind the single-flight lock); `login`/`refresh`/`socialLogin`/`exchangeToken` now throw `EmporixAuthError` on a 2xx response missing `access_token` instead of fabricating an empty session; read-only POST search endpoints (`products.searchByIds`/`searchByCodes`, `price.match`/`matchByContext`, `availability.getMany`, category product search) are marked `idempotent: true` and retry on 5xx/429 again.

- [#125](https://github.com/viuteam/emporix-sdk/pull/125) [`236caa3`](https://github.com/viuteam/emporix-sdk/commit/236caa3d42565852ce2240498794accc6c897f67) Thanks [@amnael1](https://github.com/amnael1)! - fix the HTTP retry to never replay non-idempotent requests: POST/PATCH responses with 5xx/429 are no longer retried automatically (a 5xx can arrive after the server committed — retrying `placeOrder` could duplicate orders/charges). Read-only POST endpoints can opt back in via the new `RequestOptions.idempotent: true` flag. Numeric `Retry-After` waits are now capped at 8s. 5xx responses without a `Retry-After` header now back off exponentially instead of retrying immediately.

## 2.13.1

### Patch Changes

- [#121](https://github.com/viuteam/emporix-sdk/pull/121) [`2c58d04`](https://github.com/viuteam/emporix-sdk/commit/2c58d049aacdd7cc2e05e937ef6cb9fc50145c15) Thanks [@amnael1](https://github.com/amnael1)! - Fix customer order history showing no orders. `GET /order-v2/{tenant}/orders` returns a bare JSON array (the total count lives in the `X-Total-Count` header), but `OrdersService.listMine` cast that array straight to `PaginatedItems<Order>` without wrapping it — so at runtime `.items` was `undefined` and `useMyOrders` / `useMyOrdersInfinite` (and any order-history UI) rendered no orders even when the API returned them. `listMine` now normalizes the array into the shared `{ items, pageNumber, pageSize, hasNextPage }` envelope, like every other paginated service.

- [#123](https://github.com/viuteam/emporix-sdk/pull/123) [`3d2b047`](https://github.com/viuteam/emporix-sdk/commit/3d2b047c85f0218229c1236faf3e7ec467c2c209) Thanks [@amnael1](https://github.com/amnael1)! - Fix the reward-points balance/summary erroring for customers who have no points. `GET /reward-points/public/customer` (and `…/customer/summary`) is the correct Emporix endpoint, but it answers `404 "No reward points found"` for a signed-in customer who has never earned points — i.e. every customer without a completed order. `rewardPoints.getMyPoints` now maps that 404 to `0`, and `getMySummary` to an empty summary (`{ activePoints: 0, summary: { addedPointsList: [] } }`), so `useMyRewardPoints` / `useMyRewardPointsSummary` resolve cleanly instead of throwing. The admin lookups (`getCustomerPoints` / `getCustomerSummary`) still surface 404s, where a missing customer is a real error.

## 2.12.0

### Minor Changes

- [#116](https://github.com/viuteam/emporix-sdk/pull/116) [`5411502`](https://github.com/viuteam/emporix-sdk/commit/5411502fdde0737ad457812e28a86c505f938282) Thanks [@amnael1](https://github.com/amnael1)! - Add a runtime language switch. `client.setStorefrontContext({ language })` now sets an `Accept-Language` header on every read. React's `useSiteContext()` exposes `language` + `setLanguage(lang)` (modeled on `setCurrency`), persists the choice via `EmporixStorage` (`emporix.language`), mirrors it into the server session context, and keys localized reads (products, categories, segments, cart, shopping lists, orders) by language so the cache never serves stale-language text. A new `initialLanguage` provider prop seeds the active language.

## 2.11.0

### Minor Changes

- [#114](https://github.com/viuteam/emporix-sdk/pull/114) [`ac2b2c8`](https://github.com/viuteam/emporix-sdk/commit/ac2b2c890521da017b3ef44ff15bdf6b16d69bb9) Thanks [@amnael1](https://github.com/amnael1)! - feat: invoke Emporix cloud functions

  Adds `client.cloudFunctions.invoke<TRes, TReq>(functionId, { method?, path?,
body?, query?, headers? }, auth)` — a generic call to tenant cloud functions
  (`/cloud-functions/{tenant}/functions/{id}[/sub]`), with GET/POST/PUT/DELETE and
  service / customer / anonymous / raw auth (default anonymous). Adds the React
  hooks `useInvokeCloudFunction` (mutation, any method) and `useCloudFunction`
  (GET-style query with caching), both with auto-auth (customer-if-token-else-
  anonymous) and an optional override.

## 2.10.0

### Minor Changes

- [#112](https://github.com/viuteam/emporix-sdk/pull/112) [`1f87a9b`](https://github.com/viuteam/emporix-sdk/commit/1f87a9b54ddde591716eba7427e04573113b17f9) Thanks [@amnael1](https://github.com/amnael1)! - feat: runtime currency switching

  Adds `EmporixClient.setStorefrontContext({ currency, siteCode, targetLocation })`
  to re-bind the anonymous price context at runtime (invalidating the anon session
  so the next login re-mints with the new currency — covers the pre-cart guest
  case `sessionContext.patch` cannot). Adds `useSiteContext().setCurrency(code)`,
  which re-binds the context, clears the currency-bound guest cart, and PATCHes an
  existing server session context. The storefront-demo gains a currency dropdown
  populated from the active site's `availableCurrencies`.

  On reload, the site-context `currency` now seeds from the client's configured
  `context.currency` (instead of always deriving from the site default), so a
  persisted currency choice is respected.

## 2.9.0

### Minor Changes

- [#108](https://github.com/viuteam/emporix-sdk/pull/108) [`056cb62`](https://github.com/viuteam/emporix-sdk/commit/056cb622106fa5854ec9ebbee6e91c4820e62b29) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): generate customer-management types from the real OpenAPI spec

  Replaces the hand-written customer-management mirror (B2B legal-entities /
  contact-assignments / locations) with codegen output from the vendored
  "Customer Management Service" spec, so Companies/Contacts/Locations return the
  real API shape. The `update` methods (and the matching `useUpdateCompany` /
  `useUpdateContactAssignment` / `useUpdateLocation` hooks) now type their PATCH
  body as `Partial<*Update>` to reflect the partial-update endpoint. `LegalEntity.id`
  and sibling ids are optional in the generated shape, matching the wire contract.

- [#109](https://github.com/viuteam/emporix-sdk/pull/109) [`f90e05b`](https://github.com/viuteam/emporix-sdk/commit/f90e05b97f6c022660bc36ac3656e2f48bf78e69) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): generate IAM types, add group member mutations

  Replaces the last hand-written `generated/` mirror (`iam`) with codegen from the
  vendored "IAM Service" spec, so `customerGroups.listForCompany` returns the real
  group shape (`GroupsQueryDocument` — note: the wire uses `code`/`userType`, not
  the previously-mirrored `role`, which never existed on the API). Ships the
  previously-deferred group member mutations now that the endpoints are confirmed:
  `customerGroups.addMember` / `removeMember`, plus the `useAddGroupMember` /
  `useRemoveGroupMember` React hooks. No hand-written generated mirrors remain.

- [#106](https://github.com/viuteam/emporix-sdk/pull/106) [`04b95ea`](https://github.com/viuteam/emporix-sdk/commit/04b95eab1fbf6b09ca29b0e3a98605e5ef938c6c) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): generate order-v2 types from the real OpenAPI spec

  Replaces the hand-written `order-v2` type mirror (which invented `items`,
  `{amount,currency}` totals and a top-level `orderNumber`) with codegen output
  from the vendored Emporix Order Service spec. `OrdersService` and
  `SalesOrdersService` now return the real API shape:
  - line items are `entries` (not `items`); each entry has `itemYrn`,
    `orderedAmount`/`amount`, and a nested `product`
  - `totalPrice`/`subTotalPrice` are numbers + a top-level `currency`; rich
    net/gross/tax lives in `calculatedPrice`
  - `orderNumber` is under `mixins.generalAttributes`
  - `SalesOrderPatch` is now `Partial<OrderUpdateDto>` (the real PATCH body)

  Public type surface: `Order`, `OrderEntry`, `OrderStatus`, `SalesOrder`,
  `Transition`, `SalesOrderPatch`. The unused fictional re-exports (`OrderItem`,
  `OrderMoney`, `OrderCustomer`, `OrderAddress`, `OrderPayment`, `OrderDelivery`,
  `OrderTaxLine`, `OrderMetadata`, `OrderTransition`) are removed — they had no
  runtime counterpart.

  `useReorder` now reads `entries` and re-adds each with its `itemYrn` + price row
  (`priceId`/amounts/currency) — the cart requires a price, so the previous
  `{ product: { id } }` body always failed; reorder now actually works.

- [#104](https://github.com/viuteam/emporix-sdk/pull/104) [`2bf31b2`](https://github.com/viuteam/emporix-sdk/commit/2bf31b230bc18c8ce17e3a41110e5b3edcb21f4c) Thanks [@amnael1](https://github.com/amnael1)! - feat(price): expose canonical `itemId` on price-match results + `productIdFromYrn`

  The deployed Emporix price API returns the matched item under `itemId` (with a
  localized `name`), but the OpenAPI spec/codegen type calls it `itemRef` — so the
  typed field was always `undefined` at runtime. `PriceService.match` /
  `matchByContext` / `matchByContextChunked` now expose `itemId` canonically and
  keep `itemRef` populated (mirrored from `itemId`) but `@deprecated`. Adds a
  `productIdFromYrn(yrn)` helper to extract a product id from an `itemYrn`.

- [#107](https://github.com/viuteam/emporix-sdk/pull/107) [`975290c`](https://github.com/viuteam/emporix-sdk/commit/975290c7bd6129754d82e131186cade633394836) Thanks [@amnael1](https://github.com/amnael1)! - feat(product): add searchByName free-text helper + useProductNameSearch

  `products.searchByName(term)` builds the Emporix `name:(~<term>)` regex filter
  (escaping metacharacters) and delegates to `search`, so consumers no longer
  hand-build the `q` DSL — a bare free-text term otherwise 400s with
  "No value for key …". Adds the `useProductNameSearch` React hook (disabled on
  empty/whitespace).

## 2.8.0

### Minor Changes

- [#98](https://github.com/viuteam/emporix-sdk/pull/98) [`108a724`](https://github.com/viuteam/emporix-sdk/commit/108a724f1d4342532ae8d575faa501d54d8c591f) Thanks [@amnael1](https://github.com/amnael1)! - Support partial cart-item updates. `client.carts.updateItem(cartId, itemId,
patch, auth, { partial: true })` now sends `?partial=true`, so a quantity-only
  change can be `{ quantity }` instead of a full item replace (which otherwise
  requires re-sending `itemYrn` + the `price` row). The React
  `useCartMutations().updateItem` mutation accepts an optional `partial` flag in
  its variables. Default behavior is unchanged.

## 2.7.0

### Minor Changes

- [#96](https://github.com/viuteam/emporix-sdk/pull/96) [`da1113a`](https://github.com/viuteam/emporix-sdk/commit/da1113a07f70dceb9f1cb732b28462ccb3671f4a) Thanks [@amnael1](https://github.com/amnael1)! - Fix and extend the Category service for catalogue + hierarchy browsing. Several
  methods targeted routes that don't exist on the deployed category service
  (verified against a live tenant):
  - **`categories.productsIn(...)`** requested a non-existent
    `/categories/{id}/products` route (always 404). It now resolves products via
    category **assignments** (`/categories/{id}/assignments` → keep `PRODUCT`
    refs → `/products/search`), preserving its `PaginatedItems<Product>` contract;
    categories with no products return an empty page instead of throwing.
  - **`categories.tree()`** pointed at a non-existent `/categories/{...}Tree`
    route. It now reads `/category-trees` and returns the catalogue's **root
    categories** (`Promise<Category[]>`) for top-level navigation. (Return type
    changed from the previous nested-node shape; the `rootId` argument is removed.)
  - **New `categories.subcategories(categoryId)`** (+ React `useSubcategories`):
    a category's direct child categories, resolved from `CATEGORY` assignment refs
    (mirrors `productsIn`). Returns `[]` when there are none.

  React `useCategoryTree()` now returns `Category[]` (root categories) and takes no
  `rootId`.

## 2.6.0

### Minor Changes

- [#92](https://github.com/viuteam/emporix-sdk/pull/92) [`45a2bd8`](https://github.com/viuteam/emporix-sdk/commit/45a2bd8d83cb46d775301790cb2efc60805efc90) Thanks [@amnael1](https://github.com/amnael1)! - Add opt-in reactive customer-token auto-refresh.

  Core: `EmporixClient.setCustomerTokenRefresher(refresher)` registers a
  single-flight `CustomerTokenRefresher`; on a `customer`-kind 401 the HTTP layer
  refreshes once and retries. Off by default — the customer token stays
  caller-owned.

  React: `EmporixProvider` gains `autoRefreshCustomerToken` and
  `onCustomerSessionExpired`. When enabled, a customer 401 is transparently
  refreshed via the stored refresh token (anonymous-authorized
  `GET /refreshauthtoken`) and the request is retried; B2B `legalEntityId` is
  preserved.

## 2.5.0

### Minor Changes

- [#87](https://github.com/viuteam/emporix-sdk/pull/87) [`83f5797`](https://github.com/viuteam/emporix-sdk/commit/83f5797ed8f38b63d67b9d392c0410be7a75997b) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Approval Service bindings for B2B cart/quote approval workflows.

  Core `client.approvals` (`ApprovalService`): `listApprovals`, `getApproval`,
  `createApproval`, `updateApproval` (JSON-Patch approve/reject), `deleteApproval`,
  `checkPermitted`, and `searchApprovers`. Every endpoint is customer-token-only.

  React: `useApprovals`, `useApproval`, `useCreateApproval`, and `useUpdateApproval`
  (customer-only) for B2B approval self-service.

- [#83](https://github.com/viuteam/emporix-sdk/pull/83) [`1e473ad`](https://github.com/viuteam/emporix-sdk/commit/1e473ad0abe057450abcb777d0e29312cda37530) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Catalog Management (`client.catalogs`) and Vendor Service
  (`client.vendors`) bindings: catalog CRUD (incl. catalogs-for-category) and
  vendor + vendor-location CRUD with vendor search. Server-side only — these use
  the service (clientCredentials) token.

- [#86](https://github.com/viuteam/emporix-sdk/pull/86) [`38c2510`](https://github.com/viuteam/emporix-sdk/commit/38c2510eefef3a69a941761d412163535cb6aad9) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix tenant-managed Customer Service bindings via `client.customerAdmin`:
  admin/seller CRUD over customer profiles (`listCustomers`, `searchCustomers`,
  `getCustomer`, `createCustomer`, `upsertCustomer`, `patchCustomer`,
  `deleteCustomer`) and their addresses (`listAddresses`, `getAddress`,
  `addAddress`, `upsertAddress`, `patchAddress`, `deleteAddress`, `addAddressTags`,
  `removeAddressTags`). Server-side only — distinct from the storefront
  `client.customers`.

- [#85](https://github.com/viuteam/emporix-sdk/pull/85) [`c874141`](https://github.com/viuteam/emporix-sdk/commit/c874141484731d383e5732b7b358062d412460e4) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Pick-Pack Service bindings via `client.pickPack`: packlist orders
  (`listOrders`, `getOrder`, `updateOrder`, `finishOrder`, `listOrderCycles`),
  assignees (`addAssignee`, `removeAssignee`), packaging (`updatePackaging`),
  packing events (`createEvent`, `listEvents`), and recalculation jobs
  (`triggerRecalculation`, `getRecalculationJob`). Server-side only.

### Patch Changes

- [#88](https://github.com/viuteam/emporix-sdk/pull/88) [`ea9fc34`](https://github.com/viuteam/emporix-sdk/commit/ea9fc34c78e4620f3da2bf17040739f3dfd19669) Thanks [@amnael1](https://github.com/amnael1)! - Refresh package READMEs to reflect the full service and hook surface. The
  `@viu/emporix-sdk` README now lists all 44 services (grouped by area) and the
  correct published subpath exports; the `@viu/emporix-sdk-react` README documents
  every exported hook (orders, availability, coupon, reward-points, returns,
  approvals, shopping-lists, and the chunked price hook). Docs-only — no API
  changes.

## 2.4.0

### Minor Changes

- [#82](https://github.com/viuteam/emporix-sdk/pull/82) [`4b55f1d`](https://github.com/viuteam/emporix-sdk/commit/4b55f1d3cd482b6a233a6e7a1ac7de063de89526) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix SEPA Export (`client.sepaExport`), Indexing (`client.indexing`), and
  Unit Handling (`client.units`) bindings: SEPA export jobs + file retrieval;
  search-index provider configurations + reindex; unit CRUD, unit types, and
  conversion commands. Server-side only — these use the service (clientCredentials)
  token.

- [#77](https://github.com/viuteam/emporix-sdk/pull/77) [`7adb16a`](https://github.com/viuteam/emporix-sdk/commit/7adb16a289f8480bb87f8d9d271b8502c957239c) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Brand and Label Service bindings via `client.brands` and
  `client.labels`: full CRUD (`listBrands`/`getBrand`/`createBrand`/`updateBrand`/
  `patchBrand`/`deleteBrand` and the label equivalents). Server-side only — these
  use the service (clientCredentials) token; brand reads also work anonymously.

- [#78](https://github.com/viuteam/emporix-sdk/pull/78) [`83ed37e`](https://github.com/viuteam/emporix-sdk/commit/83ed37e4e38767358e06208e64cb87004b261744) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Country and Currency Service bindings via `client.countries`
  (countries + regions: `listCountries`/`getCountry`/`patchCountry`/`listRegions`/
  `getRegion`) and `client.currencies` (currencies + exchange rates: full CRUD on
  both). Server-side only — these use the service (clientCredentials) token.

- [#75](https://github.com/viuteam/emporix-sdk/pull/75) [`2174664`](https://github.com/viuteam/emporix-sdk/commit/21746648f890410a46c95c37b218bb6bbc98ebe7) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Coupon Service bindings via `client.coupons`: coupon CRUD
  (`listCoupons`, `getCoupon`, `createCoupon`, `updateCoupon`, `patchCoupon`,
  `deleteCoupon`), validation (`validateCoupon`), redemptions (`listRedemptions`,
  `redeemCoupon`, `getRedemption`, `deleteRedemption`), and referral coupons
  (`getReferralCoupon`, `createReferralCoupon`). Methods default to the service
  token and are auth-overridable. Adds React hooks `useValidateCoupon` and
  `useRedeemCoupon` for storefront validate/redeem (browser auth context).

- [#81](https://github.com/viuteam/emporix-sdk/pull/81) [`f626ef6`](https://github.com/viuteam/emporix-sdk/commit/f626ef6ef25c6856c027402b854bf81bb14fe864) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Returns Service bindings via `client.returns`: CRUD over returns
  (`listReturns`, `getReturn`, `createReturn`, `updateReturn`, `patchReturn`,
  `deleteReturn`). Methods default to the service token and are auth-overridable;
  `patchReturn` takes a JSON-Patch op-array. Adds React hooks `useMyReturns`,
  `useReturn`, and `useCreateReturn` for customer self-service (browser customer
  token).

- [#76](https://github.com/viuteam/emporix-sdk/pull/76) [`2dddd6a`](https://github.com/viuteam/emporix-sdk/commit/2dddd6a213fa9d70bbaf0acc790eee51a7d813a8) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Reward Points Service bindings via `client.rewardPoints`: admin
  customer-points management (`listAllSummaries`, `getCustomerPoints`,
  `createCustomerPoints`, `deleteCustomerPoints`, `getCustomerSummary`,
  `addPoints`, `redeemPoints`), the signed-in customer's own points
  (`getMyPoints`, `getMySummary`, `redeemMyPoints` → coupon code), and redeem
  options (`listRedeemOptions`, `createRedeemOption`, `updateRedeemOption`,
  `deleteRedeemOption`). Admin methods default to the service token; the
  `/public/*` methods require a customer token. Adds React hooks
  `useMyRewardPoints`, `useMyRewardPointsSummary`, `useRedeemRewardPoints` and
  `useRedeemOptions`.

- [#80](https://github.com/viuteam/emporix-sdk/pull/80) [`46ddb50`](https://github.com/viuteam/emporix-sdk/commit/46ddb50f7fcf3f59269e60b5535db533cf984949) Thanks [@amnael1](https://github.com/amnael1)! - Extend `client.shipping` with delivery scheduling: delivery windows
  (`getAreaDeliveryWindows`, `getCartDeliveryWindows`, `incrementDeliveryWindowCounter`,
  `validateDeliveryWindow`), delivery times (`listDeliveryTimes`, `getDeliveryTime`,
  `createDeliveryTime`, `createDeliveryTimesBulk`, `updateDeliveryTime`,
  `patchDeliveryTime`, `deleteDeliveryTime`), delivery time slots (`listSlots`,
  `getSlot`, `createSlot`, `updateSlot`, `patchSlot`, `deleteSlot`, `deleteAllSlots`),
  and delivery cycles (`generateDeliveryCycle`). Server-side only.

- [#79](https://github.com/viuteam/emporix-sdk/pull/79) [`04b138e`](https://github.com/viuteam/emporix-sdk/commit/04b138e4c3df69786e9bcdccc9a6ce0f1c329214) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Shipping Service bindings (Phase 1 — config) via `client.shipping`:
  sites (`findSites`), zones and methods (full CRUD), cost/quote (`quote`,
  `quoteMinimum`, `quoteSlot`), shipping groups, and customer-group relations.
  Server-side only — these use the service (clientCredentials) token. Delivery
  scheduling (windows, times, slots, cycles) is not yet bound.

- [#73](https://github.com/viuteam/emporix-sdk/pull/73) [`ce6d3c1`](https://github.com/viuteam/emporix-sdk/commit/ce6d3c1d096e5f521b3d59dad9fb266fd1d743a3) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix Tax Service bindings via `client.taxes`: CRUD over per-location tax
  configurations (`listTaxConfigs`, `getTaxConfig`, `createTaxConfig`,
  `updateTaxConfig`, `deleteTaxConfig`) and net/gross tax calculation
  (`calculateTax`). Server-side only — these use the service (clientCredentials)
  token and must not be called from a browser.

## 2.3.0

### Minor Changes

- [#67](https://github.com/viuteam/emporix-sdk/pull/67) [`97cda33`](https://github.com/viuteam/emporix-sdk/commit/97cda33466e633836c046ae00dbdde051352c5f2) Thanks [@amnael1](https://github.com/amnael1)! - Add AI RAG Indexer binding: `client.ragIndexer` exposes `ragMetadata()` and
  `filterMetadata()` to discover the indexed embedding / filterable fields, plus
  `reindex()` to trigger a full asynchronous index rebuild. Server-side only —
  these use the service (clientCredentials) token (`ai.agent_read` /
  `ai.agent_manage`) and must not be called from a browser.

- [#72](https://github.com/viuteam/emporix-sdk/pull/72) [`7a3885a`](https://github.com/viuteam/emporix-sdk/commit/7a3885ad58d20c8e5726fa9e976a68588ea90e43) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix AI Service bindings via `client.ai`: text generation
  (`generateText`), chat completions (`complete`), agent CRUD (`listAgents`,
  `getAgent`, `upsertAgent`, `patchAgent`, `deleteAgent`, `searchAgents`), and
  synchronous / asynchronous agentic chat (`chat`, `chatAsync`). Server-side only
  — these use the service (clientCredentials) token and must not be called from a
  browser; both chat endpoints return arrays. Templates, import/export,
  logs/sessions and tokens are not yet bound.

- [#69](https://github.com/viuteam/emporix-sdk/pull/69) [`c79332e`](https://github.com/viuteam/emporix-sdk/commit/c79332e80f478d2d5d71d820279eda74d55eb08c) Thanks [@amnael1](https://github.com/amnael1)! - Add Fee Service bindings: `client.fees` provides CRUD over fee definitions
  (`list`/`get`/`create`/`update`/`delete`) plus item- and product-fee mappings
  (`listItemFees`/`getItemFees`/`createItemFee`/`setItemFees`/`deleteItemFees`/
  `searchItemFees`, `getProductFees`/`setProductFees`/`deleteProductFees`).
  Server-side only — these use the service (clientCredentials) token and must not
  be called from a browser.

- [#71](https://github.com/viuteam/emporix-sdk/pull/71) [`993a563`](https://github.com/viuteam/emporix-sdk/commit/993a563a2d6e20dcf218a1367c3f2dd5e77cce0e) Thanks [@amnael1](https://github.com/amnael1)! - Add Schema Service bindings: `client.schemas` provides CRUD over schemas
  (`listSchemas`/`getSchema`/`createSchema`/`updateSchema`/`deleteSchema`) plus
  `validateSchemaFile`, entity types (`listTypes`/`setSchemaTypes`), custom
  entities (`listCustomEntities`/`getCustomEntity`/`createCustomEntity`/
  `updateCustomEntity`/`deleteCustomEntity`), and custom instances
  (`listInstances`/`getInstance`/`createInstance`/`replaceInstance`/
  `patchInstance`/`deleteInstance`/`searchInstances`). Server-side only — these
  use the service (clientCredentials) token and must not be called from a
  browser. References, export/import and bulk instance ops are not yet exposed.

- [#68](https://github.com/viuteam/emporix-sdk/pull/68) [`9861d87`](https://github.com/viuteam/emporix-sdk/commit/9861d87a2e672400e2eaf1c90052bef62641c93f) Thanks [@amnael1](https://github.com/amnael1)! - Add Sequential ID Service binding: `client.sequentialIds` provides sequence
  schema admin (`listSchemas`/`getSchema`/`createSchema`/`deleteSchema`/
  `setActiveSchema`/`listSchemasByType`) and id generation (`nextId`,
  `nextIdsBatch`). Server-side only — these use the service (clientCredentials)
  token and must not be called from a browser.

- [#65](https://github.com/viuteam/emporix-sdk/pull/65) [`dca34d0`](https://github.com/viuteam/emporix-sdk/commit/dca34d044e54c305ea2a310ba349dc800ced331a) Thanks [@amnael1](https://github.com/amnael1)! - Add Shopping List bindings: `client.shoppingLists` (per-customer named lists —
  list/create/replace/delete plus read-modify-write item helpers, last-write-wins)
  and React hooks (`useShoppingLists`, `useCreateShoppingList`, `useAddToShoppingList`,
  `useRemoveFromShoppingList`, `useSetShoppingListItemQuantity`, `useDeleteShoppingList`).

- [#70](https://github.com/viuteam/emporix-sdk/pull/70) [`21063a1`](https://github.com/viuteam/emporix-sdk/commit/21063a161029c9ea22278c08f89b59a36cb7fb01) Thanks [@amnael1](https://github.com/amnael1)! - Add Webhook Service bindings: `client.webhooks` provides the event-subscription
  catalog + batch toggle (`listEventSubscriptions` / `updateEventSubscriptions`),
  delivery-config CRUD (`listConfigs` / `getConfig` / `createConfig` /
  `replaceConfig` / `patchConfig` / `deleteConfig`), `getStatistics`, and
  `getDashboardAccess`. `updateEventSubscriptions` returns the HTTP-207 per-item
  result array so callers can handle partial failures; `patchConfig` takes the
  op-based (`UPSERT`/`REMOVE`) update array. Server-side only — these use the
  service (clientCredentials) token and must not be called from a browser.

## 2.2.0

### Minor Changes

- [#61](https://github.com/viuteam/emporix-sdk/pull/61) [`4a869c9`](https://github.com/viuteam/emporix-sdk/commit/4a869c9aa60cce99b79b41b8470af367e1b4e249) Thanks [@amnael1](https://github.com/amnael1)! - Add Configuration Service bindings: `client.tenantConfig` and
  `client.clientConfig` provide full CRUD (`list`/`get`/`create`/`update`/`delete`)
  over tenant-wide and per-client configuration. Server-side only — these use the
  service (clientCredentials) token and must not be called from a browser.

- [#63](https://github.com/viuteam/emporix-sdk/pull/63) [`bb2ce4f`](https://github.com/viuteam/emporix-sdk/commit/bb2ce4f891e50e07cee02e03340d2abe1133fdc0) Thanks [@amnael1](https://github.com/amnael1)! - Add `products.searchByCodes(codes, { chunkSize? })` — bulk-fetch products by
  `code` via `POST /products/search` (`q="code:(…)"`), chunked at 100, analogous
  to `searchByIds`. Codes with query-delimiter characters are dropped with a
  warning. Adds the `useProductsByCodes` React hook (30s stale-time).

### Patch Changes

- [#62](https://github.com/viuteam/emporix-sdk/pull/62) [`9747445`](https://github.com/viuteam/emporix-sdk/commit/9747445c13a27319462755c5333c9ae0a4741e68) Thanks [@amnael1](https://github.com/amnael1)! - Report the real package version as `sdkVersion` on every log line instead of the
  hardcoded `0.0.0` placeholder. The version is now read from `package.json` and
  inlined at build time (browser-safe, no runtime filesystem access).

## 2.1.0

### Minor Changes

- [#56](https://github.com/viuteam/emporix-sdk/pull/56) [`939a1b0`](https://github.com/viuteam/emporix-sdk/commit/939a1b0a24063db38545dc81f88c319f93e81833) Thanks [@amnael1](https://github.com/amnael1)! - Add AvailabilityService (`client.availability.get` / `.getMany`) and the
  `useAvailability` / `useAvailabilities` React hooks for site-aware product
  availability. `getMany` uses the batch `POST .../search` endpoint and returns
  results in input order; an opt-in `defaultAvailableOnNotFound` treats products
  with no stock record as available. New `@viu/emporix-sdk/availability` subpath export.

- [#58](https://github.com/viuteam/emporix-sdk/pull/58) [`caaff28`](https://github.com/viuteam/emporix-sdk/commit/caaff2819e64cf42e4c58dfe4c04fa994312f901) Thanks [@amnael1](https://github.com/amnael1)! - Add PriceService.matchByContextChunked and the useMatchPricesChunked React hook:
  split large match-prices-by-context requests into bounded-concurrency chunks
  (default 50 items, 4 in flight) with per-chunk error handling.

- [#57](https://github.com/viuteam/emporix-sdk/pull/57) [`0302ea3`](https://github.com/viuteam/emporix-sdk/commit/0302ea368e6d7feb0a064aac71a6f5314380deb3) Thanks [@amnael1](https://github.com/amnael1)! - Add ProductService.listVariantChildren / listVariantChildrenAll and the
  useVariantChildren React hook to resolve the VARIANT children of a
  PARENT_VARIANT product without hand-building the search query.

## 2.0.0

### Major Changes

- [#52](https://github.com/viuteam/emporix-sdk/pull/52) [`26640fe`](https://github.com/viuteam/emporix-sdk/commit/26640fe281083e6ce0475a547e292ac82ba7d9bf) Thanks [@amnael1](https://github.com/amnael1)! - Add `client.media.download(assetId, auth?)` for retrieving asset content via `GET /media/{tenant}/assets/{id}/download`. Returns a discriminated union:
  - `{ kind: "redirect", url }` for `PUBLIC` assets — the SDK captures the server's 30x `Location` header so the caller can redirect the user to the storage URL without proxying bytes.
  - `{ kind: "bytes", data, etag?, contentType? }` for `PRIVATE` assets — the SDK returns the response body as an `ArrayBuffer`. When the server uses the OpenAPI-documented `text/plain` + base64 wire format, the SDK decodes it transparently; binary content types are passed through.

  Also adds a low-level `HttpClient.requestRaw` escape hatch (used internally by `download`) for endpoints whose responses are not JSON. Auth resolution + timeout + logging are applied; the retry-on-5xx and 401-reauth-once paths from `request` are intentionally skipped (callers of `requestRaw` handle their own response shape).

  Browser note: `download()` uses `redirect: "manual"` so it can observe `PUBLIC` redirect URLs. In Node this works as documented; in a browser the redirect `Location` is hidden by the fetch spec — there, `PUBLIC` downloads will surface as an error. Browser code should use the asset's `url` field (for `LINK` assets) or render `PUBLIC` `BLOB` assets via the storage URL directly.

  **Breaking — `media.list()`** now returns `PaginatedItems<Asset>` instead of `Asset[]`. Callers must read `.items` for the array. The new shape includes `pageNumber`, `pageSize`, and the standard `hasNextPage` heuristic so paginated listings behave like every other list endpoint in the SDK. The previous shape silently truncated at the server-default page size (60); the new shape makes pagination explicit.

  ```ts
  // before
  const assets = await client.media.list(); // Asset[], page 1 only
  // after
  const { items, hasNextPage } = await client.media.list({ pageSize: 100 });
  ```

  `client.media.listForProduct(productId)` shares the same envelope change.

  **Breaking — `media.update()`** now takes a discriminated input matching `create()`:

  ```ts
  // before
  await client.media.update(id, patch);
  // after — JSON path (refIds, details, url, metadata)
  await client.media.update(id, { kind: "json", body: patch });
  // after — BLOB file-replacement (multipart, up to 10MB)
  await client.media.update(id, { kind: "blob", file, body });
  ```

  The previous signature only supported the JSON path; the new BLOB path closes the gap where re-uploading bytes required `remove` + `create` (and lost the asset id). A new `client.media.replaceFile(assetId, { file, access, ... })` sugar wraps the common case.

  New named type exports: `AssetUpdateBlobInput`, `AssetUpdateLinkInput`, `ListAssetsQuery`.

## 1.0.0

### Minor Changes

- [#15](https://github.com/viuteam/emporix-sdk/pull/15) [`5c51a58`](https://github.com/viuteam/emporix-sdk/commit/5c51a58313c63cb7a9e34a4c5e6dc1da2017a827) Thanks [@amnael1](https://github.com/amnael1)! - `credentials.storefront.context` (`{ currency, siteCode, targetLocation }`)
  is now sent at anonymous-login so `prices.matchByContext` resolves prices
  from the session. Adds the `useMatchPrices` React hook. The next-app-router
  and vite-spa examples now include an anonymous guest-checkout flow.

  BREAKING: `CartService.create` now returns the generated `CartCreated`
  (`{ cartId, yrn }`) — the actual create-endpoint response — instead of the
  `Cart` GET model. Read `cart.cartId` (not `cart.id`) from the result.

- [#17](https://github.com/viuteam/emporix-sdk/pull/17) [`bda4bd8`](https://github.com/viuteam/emporix-sdk/commit/bda4bd8b5b02e2b397f3a0751a45ac204b8572a0) Thanks [@amnael1](https://github.com/amnael1)! - Anonymous session continuity: when the cached anonymous access token is
  expired (or rejected with a 401), the SDK now **refreshes via the refresh
  token first**, preserving the same `sessionId` (and thus the anonymous
  cart), and only falls back to a brand-new anonymous login if the refresh
  fails. Previously every expiry/401 started a fresh session with a new
  `sessionId`. Adds an optional `expireAnonymous()` to the `TokenProvider`
  interface (used by the HTTP 401 path to keep the refresh token);
  `invalidateAnonymous()` still performs a full reset.

- [#47](https://github.com/viuteam/emporix-sdk/pull/47) [`765c54e`](https://github.com/viuteam/emporix-sdk/commit/765c54e8fd61e33cb0d4cc241415e9c56f45c729) Thanks [@amnael1](https://github.com/amnael1)! - B2B foundation:
  - New `client.companies` / `client.contacts` / `client.locations` services over Customer Management (legal entities, contact assignments, locations).
  - New `client.customerGroups` (read-only) over IAM (groups filtered by `b2b.legalEntityId`).
  - New `EmporixInsufficientScopeError` subclass of `EmporixForbiddenError`, surfaced from 403 responses that carry a `missing scope: …` detail. Carries `requiredScope`.
  - New `ServiceName` entries `"customer-management"` and `"iam"` for logger scoping.

  No breaking changes. Existing `cart.getCurrent({ legalEntityId })` and `customer.refresh({ legalEntityId })` are now exercised in tests.

- [#49](https://github.com/viuteam/emporix-sdk/pull/49) [`f18e55c`](https://github.com/viuteam/emporix-sdk/commit/f18e55ceec9784e5aad6e95604e016c5858f9bdc) Thanks [@amnael1](https://github.com/amnael1)! - Expose B2B services as subpath imports: `@viu/emporix-sdk/companies`, `@viu/emporix-sdk/contacts`, `@viu/emporix-sdk/locations`, `@viu/emporix-sdk/customer-groups`. The services were already reachable via the package root; this adds the matching `exports` entries and `tsup` build artefacts so tree-shaking and selective imports work the same way they do for `./customer`, `./product`, etc.

- [#5](https://github.com/viuteam/emporix-sdk/pull/5) [`f312f22`](https://github.com/viuteam/emporix-sdk/commit/f312f228f17686476ce3458436758bd05af63fce) Thanks [@amnael1](https://github.com/amnael1)! - Fix two defects found by live verification of the example apps:
  - **Browser compatibility:** the SDK read `process.env` unconditionally
    (logger level resolution + console-logger `pretty` default), throwing
    `ReferenceError: process is not defined` in browsers/edge runtimes. All env
    reads now go through a guarded `readEnv()`. The SDK works in the browser
    without `logger: false`.
  - **`credentials.backend` is now optional.** Storefront/SPA apps use only
    `credentials.storefront` (anonymous) plus caller-supplied customer tokens and
    must never ship a backend secret. `validateConfig` no longer requires
    `backend`; a missing backend is enforced lazily (clear `EmporixAuthError`)
    only when a `service` AuthContext is actually used.

- [#7](https://github.com/viuteam/emporix-sdk/pull/7) [`959c6cc`](https://github.com/viuteam/emporix-sdk/commit/959c6cc3d0a4a37870cb72d5573b6fde9b0faa65) Thanks [@amnael1](https://github.com/amnael1)! - Add CheckoutService (cart and quote checkout, `saas-token` header, guest
  checkout, `siteCode`) and PaymentGatewayService (frontend payment modes,
  post-checkout deferred authorize). HttpClient gains per-request `headers`;
  `saas-token` is added to the redaction floor. New subpath exports
  `@viu/emporix-sdk/checkout` and `@viu/emporix-sdk/payment`.

- [#2](https://github.com/viuteam/emporix-sdk/pull/2) [`d52bcdc`](https://github.com/viuteam/emporix-sdk/commit/d52bcdc79433daaf143586264a409cad57e404a1) Thanks [@amnael1](https://github.com/amnael1)! - Add OpenAPI codegen pipeline and the Customer, Product, Category and Cart
  service facades plus the EmporixClient aggregator with per-service subpath
  exports.

- [#26](https://github.com/viuteam/emporix-sdk/pull/26) [`18e34a0`](https://github.com/viuteam/emporix-sdk/commit/18e34a03cbf4fbfe15a7e4995228bb5268b0e2ee) Thanks [@amnael1](https://github.com/amnael1)! - Customer-cart onboarding on login. After `useCustomerSession.login()` (or the SSO flows `socialLogin` / `exchangeToken`) succeeds, the SDK now automatically loads (or creates) the customer's open Emporix cart for the configured `siteCode` and merges any guest cart into it. The resulting `cartId` is written into `EmporixStorage`, so the UI sees the cart immediately.

  **SDK (`@viu/emporix-sdk`)**
  - `EmporixClient.config` is now a public read-only field, so hosts can read static settings such as `storefront.context.siteCode` without re-plumbing.
  - **BREAKING:** `CartService.getCurrent(auth)` is now `getCurrent(auth, { siteCode, type?, legalEntityId?, create? })`. `siteCode` is required per the Emporix spec. Returns `null` on 404; with `create: true`, Emporix creates a new cart if none matches.
  - **BREAKING / fix:** `CartService.merge(anonymousCartId, auth)` is now `merge(customerCartId, anonymousCartIds: string[], auth)`. The old signature put the wrong cart-id in the path and sent an empty body — it never actually worked against Emporix. The new signature matches the documented contract (`POST /cart/{tenant}/carts/{customerCartId}/merge` with body `{ carts: […] }`).

  **React (`@viu/emporix-sdk-react`)**
  - `useCustomerSession.login()`, `socialLogin()`, and `exchangeToken()` now run a best-effort cart-onboarding step: `client.carts.getCurrent({ siteCode, create: true })` to load (or create) the customer cart, then `client.carts.merge(customerCartId, [anonCartId])` if a guest `cartId` was in storage, and finally `storage.setCartId(customerCartId)`. Failures are swallowed so login never blocks on cart trouble. Skipped silently if no `storefront.context.siteCode` is configured.

  **Migration**

  ```ts
  // SDK getCurrent:
  - const cart = await client.carts.getCurrent(auth.customer(token));
  + const cart = await client.carts.getCurrent(auth.customer(token), { siteCode: "main" });

  // SDK merge:
  - await client.carts.merge(anonCartId, auth.customer(token));
  + await client.carts.merge(customerCartId, [anonCartId], auth.customer(token));
  ```

  React consumers do not need to change anything — the new behavior kicks in automatically as long as the client's `storefront.context.siteCode` is set (the vite-spa Example already does).

- [#19](https://github.com/viuteam/emporix-sdk/pull/19) [`2f823b8`](https://github.com/viuteam/emporix-sdk/commit/2f823b8eb72eca17863757c3f6ccbf3e76442ee3) Thanks [@amnael1](https://github.com/amnael1)! - Add real customer logout. `customers.logout(auth)` calls
  `GET /customer/{tenant}/logout?accessToken=…` authorized with the customer
  token, invalidating it server-side (204). `useCustomerSession().logout()` is
  now async: it performs the server logout best-effort (ignoring failures, e.g.
  an already-expired token) and then clears the local session. The token is
  sent only as a query param the SDK never logs (the logger uses the path, not
  the full URL).

- [#22](https://github.com/viuteam/emporix-sdk/pull/22) [`5770532`](https://github.com/viuteam/emporix-sdk/commit/57705327b4d58b1ac410ee958f85ae858a6c862d) Thanks [@amnael1](https://github.com/amnael1)! - Add `SegmentService` (storefront reads only): `list`, `get`, `listItems`,
  `listSegmentItems`, `getCategoryTree`, plus the hydrate helpers
  `listMyProductIds` / `listMyCategoryIds` / `listMyProducts` /
  `listMyCategories` that map segment-item ids to real `Product` /
  `Category` objects via parallel `products.get` / `categories.get` calls.
  All methods require a customer/raw `AuthContext` and use the shared
  `requireCustomer` guard (also adopted by `customer.ts` and `payment.ts`).

  React adds three lightweight hooks: `useMySegments`, `useMySegmentItems`,
  `useMySegmentCategoryTree`. Each reads the customer token from the
  storage and is `enabled: false` when there is no token (no network call
  for guests). Exposed on the `@viu/emporix-sdk/segment` subpath.

- [#18](https://github.com/viuteam/emporix-sdk/pull/18) [`7da7b21`](https://github.com/viuteam/emporix-sdk/commit/7da7b217912782ba5d9b3f1e959d78d70c32c4ba) Thanks [@amnael1](https://github.com/amnael1)! - Add customer token refresh. `customers.refresh({ refreshToken, saasToken?,
legalEntityId? }, auth?)` calls `GET /customer/{tenant}/refreshauthtoken`
  (authorized with an anonymous token, default), returning a new
  `CustomerSession` with the **same `sessionId`**. The refresh endpoint does
  not return a `saas_token`, so the original is carried forward via the
  `saasToken` input. `useCustomerSession` now captures the refresh/saas tokens
  at `login`, exposes `refreshToken`, and adds a `refreshSession()` action
  that exchanges the refresh token and updates the stored customer token.

- [#1](https://github.com/viuteam/emporix-sdk/pull/1) [`4cdfa41`](https://github.com/viuteam/emporix-sdk/commit/4cdfa411ffb48b79510b0e98faa9ddf6f8c0600c) Thanks [@amnael1](https://github.com/amnael1)! - Add SDK foundation: config validation, EmporixError hierarchy, per-service
  logger with redaction, TokenProvider (service + anonymous with
  sessionId-preserving refresh), and the HTTP client with retry and 401
  asymmetry.

- [#14](https://github.com/viuteam/emporix-sdk/pull/14) [`4d87f11`](https://github.com/viuteam/emporix-sdk/commit/4d87f11a022996a49dad04af1404394cdd60804f) Thanks [@amnael1](https://github.com/amnael1)! - BREAKING: every service request body now uses the generated OpenAPI request
  type. `carts.create` takes `CreateCart`, `carts.addItem` takes
  `CartItemRequest` (now requires `product`/`quantity`/`price`),
  `carts.updateItem` takes `UpdateCartItem`, `checkout.placeOrder` takes
  `RequestCheckout`, `checkout.placeOrderFromQuote` takes
  `RequestFromQuoteCheckout`, `payments.authorize` takes
  `AuthorizePaymentRequest` (`{ order: { id }, … }`),
  `customers.changePassword` takes `{ currentPassword, newPassword }`,
  `customers.confirmPasswordReset` takes `{ token, password }`,
  `customers.signup`/`update`/`addresses.*` take the generated DTOs. All
  ergonomic input wrappers and input transformations are removed — callers
  send the exact wire shape. `useCartMutations.addItem`/`updateItem` mutation
  variables change accordingly. `CustomerService.login` keeps its literal
  `{ email, password }` input and snake_case `CustomerSession` response (no
  generated request type exists for it).

- [#12](https://github.com/viuteam/emporix-sdk/pull/12) [`693c58c`](https://github.com/viuteam/emporix-sdk/commit/693c58c5d148eeef746aef18a8f5dada766d7041) Thanks [@amnael1](https://github.com/amnael1)! - BREAKING: service methods now return the generated OpenAPI types instead of
  the simplified hand-rolled interfaces. `Product`, `Cart`, `Category`,
  `CategoryNode`, `CheckoutResult`, `PaymentMode`, `Customer`, and `Address`
  are now type aliases over the generated schemas, so all API fields are typed
  and available. Code that relied on the previous narrow shapes may need to
  adjust field access — notably `Customer.email` is now `Customer.contactEmail`,
  `Cart.items` / `Product.id` are optional per the spec, and product `name` is a
  localized object. `CustomerService.login` / `CustomerSession` are unchanged
  (the login wire is snake_case; camelCase is deprecated).

- [#6](https://github.com/viuteam/emporix-sdk/pull/6) [`59b78a8`](https://github.com/viuteam/emporix-sdk/commit/59b78a87d1dd56568e068c0a7738223714cb086b) Thanks [@amnael1](https://github.com/amnael1)! - Fix `CustomerService.login` wire mapping. The Emporix `CustomerToken` response
  is snake_case (`access_token`, `saas_token`, `refresh_token`, `session_id`,
  `expires_in`); the camelCase variants are deprecated in the spec and may be
  absent on real tenants, so the previous camelCase-only mapping returned
  `undefined` tokens. Mapping is now snake_case-first with a camelCase fallback,
  and `CustomerSession` additionally exposes `sessionId` and `expiresIn`. The
  `saasToken` (JWT) is documented as required for the checkout `saas-token`
  header.

- [#21](https://github.com/viuteam/emporix-sdk/pull/21) [`877c2ab`](https://github.com/viuteam/emporix-sdk/commit/877c2abf791a6d67d438849cd800d5704ec486cb) Thanks [@amnael1](https://github.com/amnael1)! - Add `MediaService`. `client.media.create({ kind: "blob" | "link", ... })`
  posts to `POST /media/{tenant}/assets` (multipart for BLOB, JSON for LINK);
  convenience helpers `uploadFile`, `link`, `attachToProduct`,
  `detachFromProduct`, `listForProduct` wrap the common product-attachment
  flows. `HttpClient` now passes `FormData` bodies through `fetch` verbatim
  (no Content-Type/JSON-stringify). React adds a thin `useProductMedia(id)`
  hook that reads `productMedia` from the existing product query (no
  service-token call in the browser).

  BREAKING: `ProductService.media` is removed — it called a path
  (`/product/{tenant}/products/{id}/media`) that does not exist in the
  Emporix Product API. Migrate to `client.media.listForProduct(productId)`
  (admin/server) or read `product.productMedia` from `client.products.get`
  (storefront).

- [#37](https://github.com/viuteam/emporix-sdk/pull/37) [`380796a`](https://github.com/viuteam/emporix-sdk/commit/380796a53d9543b379b21eb414e3ebc5586e55f8) Thanks [@amnael1](https://github.com/amnael1)! - Add Site Settings Service binding — first stage of multi-site foundation.

  **SDK**
  - `client.sites.list()` — list active sites for the tenant.
  - `client.sites.get(code)` — retrieve one site by code.
  - `client.sites.current()` — convenience for the `default: true` site.
  - New `Site` type mirroring the `SiteDto` schema (code, name, active,
    default, currency, languages, homeBase, shipToCountries, …).

  **React**
  - `useSites()` — list active sites.
  - `useDefaultSite()` — the default site.

  No breaking changes. The active-site runtime context (provider state,
  `setSite`, cache-key migration) follows in MS-2.

- [#39](https://github.com/viuteam/emporix-sdk/pull/39) [`141521c`](https://github.com/viuteam/emporix-sdk/commit/141521c91f88171006067255294a45b9fdc01a43) Thanks [@amnael1](https://github.com/amnael1)! - Multi-site MS-3: server-side session-context sync.

  **SDK**
  - `client.sessionContext.get()` — `GET /session-context/{tenant}/me/context`.
    Returns `null` (not throws) when the server returns 404 — i.e. when the
    user has not created a cart yet and no session-context exists.
  - `client.sessionContext.patch(input)` — `PATCH /session-context/{tenant}/me/context`
    with optimistic-locking. Looks up `metadata.version` via GET first
    unless caller provides one. Returns `true` when applied, `false` when
    there is no session context yet (404 on the GET → patch skipped).
  - New `SessionContext` and `SessionContextPatch` types.

  **React**
  - `setSite()` is now async. It flips local state + storage + cart-id
    - cache-invalidation synchronously (optimistic UI), then PATCHes the
      server. Skips the PATCH when no session exists yet (404 on GET).
  - `useSiteContext()` gains `isSwitching: boolean` and
    `switchError: Error | null`. The optimistic state is NOT rolled back
    on PATCH failure — surface the error in UI; the next user interaction
    retries.

  No breaking changes. Existing call sites continue to work — `setSite("X")`
  without `await` still flips the UI; awaiting it blocks until the
  server-side sync completes.

- [#42](https://github.com/viuteam/emporix-sdk/pull/42) [`8d22fb8`](https://github.com/viuteam/emporix-sdk/commit/8d22fb8d4cdf5e2ddeba7273ffe4b41a1630d463) Thanks [@amnael1](https://github.com/amnael1)! - Add opt-in telemetry channel for observability + ops-tuning.

  **SDK (additive)**
  - `TokenProvider.onRefresh(listener)` — optional subscription to
    token-refresh events. `DefaultTokenProvider` implements it (anonymous
    refresh path).

  **React (additive)**
  - `<EmporixProvider onTelemetry={fn}>` — receives a typed event stream
    covering cache hit/miss, refetches, errors, mutations, auth refreshes,
    and storage writes.
  - `useEmporixTelemetry()` — returns `{ emit }` for consumer-side custom
    events on the same channel.
  - `EmporixStorage.subscribeAll(listener)` — optional subscription to all
    storage write events. Implemented in all three built-in adapters
    (memory, localStorage, cookie).

  **Event types:**
  - `cache.hit`, `cache.miss`, `query.refetch`, `query.error`
  - `mutation.success`, `mutation.error`
  - `auth.refresh`
  - `storage.write`
  - `custom`

  No breaking changes. The entire telemetry layer is no-op when
  `onTelemetry` is not passed. Existing `TokenProvider` / `EmporixStorage`
  implementations continue to work without implementing the new optional
  methods.

- [#50](https://github.com/viuteam/emporix-sdk/pull/50) [`4157818`](https://github.com/viuteam/emporix-sdk/commit/4157818c27b32ff32a1a41235bc7920137402f88) Thanks [@amnael1](https://github.com/amnael1)! - Order service (customer foundation):
  - New `client.orders` — `listMine` / `get` / `transition` / `cancel` over the customer-facing `/order-v2/{tenant}/orders/*` endpoints. All methods accept an `opts.saasToken` forwarded as the `saas-token` header.
  - New `client.salesOrders` — `get` / `update` over `/order-v2/{tenant}/salesorders/{id}` for backend / service-account use (status, mixins, custom attributes patches). `update` accepts `opts.recalculate` (server default `true`).
  - New hand-rolled `Order`, `OrderItem`, `OrderStatus`, `OrderTransition`, `SalesOrderPatch` types (pending real codegen).
  - New subpath export `@viu/emporix-sdk/orders`.
  - New `client.carts.addItemsBatch(cartId, items, auth)` — wraps `POST /cart/{tenant}/carts/{cartId}/itemsBatch` (cap 200 items per call). Per-entry status surfaces partial failures via the generated `BatchResponse` shape.

  No breaking changes. The full `/salesorders` admin list, order split, returns, and order events are deferred sub-specs.

- [#24](https://github.com/viuteam/emporix-sdk/pull/24) [`2014f71`](https://github.com/viuteam/emporix-sdk/commit/2014f710ee363f35aea1d8af0e85bce69a5bc40a) Thanks [@amnael1](https://github.com/amnael1)! - Harmonize all paginated SDK surfaces on `PaginatedItems<T>`. Removes the
  legacy `Page<T>` shape (whose `total` was always `NaN`, since the HTTP
  client never exposed `X-Total-Count`) and the `paginate()` async
  iterator.

  **BREAKING:**
  - `ProductService.list` / `ProductService.search` now return
    `PaginatedItems<Product>` (`{ items, pageNumber, pageSize, hasNextPage }`)
    instead of `Page<Product>` (`{ items, total, offset, limit }`).
  - `CategoryService.list` returns `PaginatedItems<Category>`;
    `CategoryService.productsIn` returns `PaginatedItems<Product>`.
  - `useProducts` / `useCategories` now resolve to `PaginatedItems<T>`.
  - `Page<T>` and `paginate()` are no longer exported from `@viu/emporix-sdk`.

  **Fixed:**
  - `useProductsInfinite` previously over-fetched a trailing empty page
    before terminating, and its `getNextPageParam` was tied to the
    fetched-page count rather than the cursor. It now derives the next
    page from `last.hasNextPage` / `last.pageNumber + 1` — same pattern as
    the segment-hydrate infinite hooks.

  **Added:**
  - `useCategoriesInfinite` — mirror of `useProductsInfinite`.
  - `iterateAll<T>(fetchPage, start?)` async iterator over
    `PaginatedItems<T>`. Replaces `paginate()` for "iterate every item
    across pages" use cases.

  **Migration:**

  ```ts
  // Before
  const { items, total } = await client.products.list({ pageNumber: 1, pageSize: 50 });
  // total was always NaN.

  // After
  const { items, hasNextPage } = await client.products.list({ pageNumber: 1, pageSize: 50 });
  ```

  ```ts
  // Before
  for await (const p of paginate((offset, limit) => svc.list(...), 50)) { ... }

  // After
  for await (const p of svc.listAll({ pageSize: 50 })) { ... }
  // or, for custom sources:
  for await (const x of iterateAll<X>((pageNumber) => fetchPage(pageNumber))) { ... }
  ```

- [#13](https://github.com/viuteam/emporix-sdk/pull/13) [`dfabb02`](https://github.com/viuteam/emporix-sdk/commit/dfabb02882ca65e2a32e4a52082c0b14dc71faa8) Thanks [@amnael1](https://github.com/amnael1)! - Add `PriceService` (price matching only). `prices.matchByContext(input, auth?)`
  resolves prices from the session context (default anonymous token);
  `prices.match(input, auth?)` resolves from an explicit context (default
  service token). Both the request and the response use the generated price
  schema — `PriceMatchByContextInput` (`MatchByContext`), `PriceMatchInput`
  (`Match`), `PriceMatch` (`MatchResponse`) — so every spec field is typed.
  Exposed on `EmporixClient.prices` and via the `@viu/emporix-sdk/price`
  subpath.

- [#31](https://github.com/viuteam/emporix-sdk/pull/31) [`13f23bd`](https://github.com/viuteam/emporix-sdk/commit/13f23bd9016903c59ca1bfa0b340ff096587131e) Thanks [@amnael1](https://github.com/amnael1)! - Add npm publish readiness metadata: `license` (MIT), `repository`, `bugs`, `homepage`, `author`, `keywords` in `package.json`. Adds the `LICENSE` file at the repo root (npm includes it in each package tarball automatically). No code changes; the next release will be the first one with full npm-side metadata for discoverability + provenance attestation.

- [#48](https://github.com/viuteam/emporix-sdk/pull/48) [`5f330d5`](https://github.com/viuteam/emporix-sdk/commit/5f330d521119e36ca95b8cfc3bed049572fd1c03) Thanks [@amnael1](https://github.com/amnael1)! - Raise Node.js engines floor from `>=18` to `>=20.19.0`. Node 18 reached end-of-life on 30 April 2025; Node 20 LTS (≥ 20.19.0, which ships flag-free `require(esm)`) is the new minimum. Development happens on Node 24 LTS (`.nvmrc` updated); CI exercises Node 20, 22, and 24.

  No code changes — no SDK feature uses a Node API beyond what Node 20 provides. Browser consumers are unaffected.

- [#23](https://github.com/viuteam/emporix-sdk/pull/23) [`027b816`](https://github.com/viuteam/emporix-sdk/commit/027b816c171e81263b99b791916e33816f148839) Thanks [@amnael1](https://github.com/amnael1)! - Segment hydrate now uses a single Emporix `POST /search` per page instead
  of N+1 `GET /products/{id}` calls. New
  `ProductService.searchByIds(ids, { chunkSize? }, auth?)` and
  `CategoryService.searchByIds(...)` POST `/search` with
  `q="id:(id1,id2,…)"`, chunking at 100 IDs by default. Adds the generic
  `PaginatedItems<T>` (`{ items, pageNumber, pageSize, hasNextPage }`) in
  `core/context.ts`.

  **BREAKING:** `SegmentService.listMyProducts` and
  `SegmentService.listMyCategories` now return `PaginatedItems<Product>` /
  `PaginatedItems<Category>` instead of a flat `Product[]` / `Category[]`.
  `SegmentService.listItems` gains optional `pageNumber` / `pageSize`
  params (additive). `listMyProductIds` / `listMyCategoryIds` are
  unchanged.

  React adds four new hooks: `useMySegmentProducts` /
  `useMySegmentProductsInfinite` and `useMySegmentCategories` /
  `useMySegmentCategoriesInfinite`. The infinite variants use
  `useInfiniteQuery` with a `pageNumber` cursor and `hasNextPage`-driven
  `getNextPageParam`. All four are disabled when no customer token is in
  storage.

- [#20](https://github.com/viuteam/emporix-sdk/pull/20) [`4cda829`](https://github.com/viuteam/emporix-sdk/commit/4cda82963d307fa12b1e1e628be31879f464ed9d) Thanks [@amnael1](https://github.com/amnael1)! - Add Emporix customer SSO support. `customers.socialLogin({ code, redirectUri,
codeVerifier?, sessionId? })` performs the Authorization-Code code exchange
  (`POST /customer/{tenant}/socialLogin`); `customers.exchangeToken({
subjectToken, config? })` performs the RFC 8693 token exchange
  (`POST /customer/{tenant}/exchangeauthtoken`). Both default to anonymous auth
  and return a `CustomerSession` (now with optional `socialAccessToken` /
  `socialIdToken` from socialLogin); `expires_in` is normalized to a number
  across both flows. `useCustomerSession` gains `socialLogin` and
  `exchangeToken` actions that store the session like `login`.

- [#25](https://github.com/viuteam/emporix-sdk/pull/25) [`277ae71`](https://github.com/viuteam/emporix-sdk/commit/277ae7195ab9eecb87677fff4e8fcd16ea3b920b) Thanks [@amnael1](https://github.com/amnael1)! - Hook-only guest checkout + persistent anonymous cart.

  **SDK (`@viu/emporix-sdk`)**
  - New `AnonymousSessionStore` interface and optional `TokenProvider.attachAnonymousStore` method. When a host (e.g. `EmporixProvider`) supplies a store, `DefaultTokenProvider` bootstraps `anon` from the store on first use (taking the refresh-token path, so `sessionId` is preserved) and writes the rotated `refreshToken` + `sessionId` back after every login / refresh. With no store attached, behavior is identical to before.
  - `invalidateAnonymous()` now also clears the attached store (`write(null)`).
  - `EmporixClient.tokenProvider` is now a public, read-only field — so hosts can call `attachAnonymousStore` after construction.

  **React (`@viu/emporix-sdk-react`)**
  - `TokenStorage` renamed to `EmporixStorage` (alias `TokenStorage` is kept). New methods: `getCartId / setCartId`, `getAnonymousSession / setAnonymousSession`. All three storage backends — memory, `localStorage`, cookie — implement them.
  - `EmporixProvider` wires the storage's anonymous-session accessors to the SDK's `attachAnonymousStore` so the anonymous cart can survive a browser reload.
  - New `useCreateCart` mutation hook: auto-detects customer vs anonymous auth and persists `cartId` via `storage.setCartId`.
  - `useCheckout` no longer throws on missing customer token — it auto-detects (customer if a token is stored, else anonymous). `usePaymentModes` keeps its customer-only behavior. Backward-compatible for existing logged-in flows.

  **Migration**

  No code change needed for existing consumers — both packages' changes are additive or strict supersets. New persistence kicks in automatically when consumers use one of the persistent storage backends (`createLocalStorageStorage()` or `createCookieStorage()`).

### Patch Changes

- [#7](https://github.com/viuteam/emporix-sdk/pull/7) [`e10854f`](https://github.com/viuteam/emporix-sdk/commit/e10854fc9ef11fec74f24e65dedbe11c3ca09d22) Thanks [@amnael1](https://github.com/amnael1)! - Document the checkout & payment flow (docs/checkout.md, saas-token note in
  docs/auth.md, README links) and add a Next.js checkout-step example. No API
  changes.

- [#28](https://github.com/viuteam/emporix-sdk/pull/28) [`4fc01ef`](https://github.com/viuteam/emporix-sdk/commit/4fc01ef737c9397407937ee9ca8098a781ac075e) Thanks [@amnael1](https://github.com/amnael1)! - Add live end-to-end test suite (`@viu/emporix-e2e`, private) running through the `examples/vite-spa` Example against the `viu` tenant. Six specs cover the four critical user flows:
  - **`catalog.spec.ts`** — anonymous catalog renders 12 products; only `GET /anonymous/login` + `GET /product/viu/products` hit Emporix on `/`.
  - **`customer-session.spec.ts`** — login resolves the customer profile + stores the token; logout clears the token.
  - **`guest-checkout.spec.ts`** — `useCreateCart` → `useCartMutations.addItem` → `useCheckout.placeOrder` (anonymous) → real order `EONxxxx` placed on `viu`.
  - **`customer-cart-onboarding.spec.ts`** — guest cart created → login → `GET /cart/viu/carts?siteCode=main&create=true` + `POST /merge` fire → `storage.cartId` switched to the customer cart.

  This is the first **live** verification of the PR #26 customer-cart-onboarding flow, previously covered only by MSW mocks. No SDK/React code changes — the suite is purely additive test infrastructure (separate `e2e/` workspace package, `@playwright/test` v1.49, `workflow_dispatch` CI workflow). Credentials are env-driven (`EMPORIX_TEST_CUSTOMER_EMAIL` / `_PASSWORD`); login-bound specs skip cleanly without them. Passwords are filled via a custom `fillSecret` helper that bypasses `page.fill()` so values never appear in the HTML report or action log.

  Local runs: `pnpm e2e`. CI runs: trigger `e2e.yml` from the Actions tab. See [`docs/e2e.md`](../docs/e2e.md) for authoring workflow + Playwright Agent CLI usage.

- [#4](https://github.com/viuteam/emporix-sdk/pull/4) [`5f6cb4a`](https://github.com/viuteam/emporix-sdk/commit/5f6cb4ad207f4a1c8562d1da1713255762b9c436) Thanks [@amnael1](https://github.com/amnael1)! - Add documentation (root + package READMEs, CONTRIBUTING, docs/logging,
  docs/auth, docs/react) and runnable examples (node-server, vite-spa,
  next-app-router). No API changes.

- [#11](https://github.com/viuteam/emporix-sdk/pull/11) [`40f8e65`](https://github.com/viuteam/emporix-sdk/commit/40f8e65177699685c1114714f5b3f080cfab89f2) Thanks [@amnael1](https://github.com/amnael1)! - Order `exports` conditions so `types` resolves first. Node and the
  TypeScript resolver evaluate `exports` conditions in declaration order;
  with `import`/`require` listed before `types`, the `types` condition was
  never reached, emitting build warnings and preventing consumers from
  picking up the generated `.d.ts` entry points. Every subpath in both
  packages now uses `{ types, import, require }` order.

- [#44](https://github.com/viuteam/emporix-sdk/pull/44) [`d0cc756`](https://github.com/viuteam/emporix-sdk/commit/d0cc75603db779447c4ffe84aa349c8e59db13df) Thanks [@amnael1](https://github.com/amnael1)! - Include LICENSE in the published npm tarballs. The `files` array already
  declared `LICENSE` but the file was only present at the repo root; npm
  publishes per-package, so a copy now lives inside each package directory.
  Fixes "License: not specified" on npmjs.com and unblocks corporate
  license-compliance scanners (Snyk, Black Duck).

- [#46](https://github.com/viuteam/emporix-sdk/pull/46) [`11ca224`](https://github.com/viuteam/emporix-sdk/commit/11ca22430e376814819faec0f9946a234ef0e9bd) Thanks [@ndyn](https://github.com/ndyn)! - Pre-1.0 publish metadata polish:
  - **`@viu/emporix-sdk-react`**: tighten the `@tanstack/react-query` peer
    range from `^5.0.0` to `^5.51.0`. This matches the version the package
    is developed and tested against. The previous range claimed support
    for v5.0–v5.50 that was never exercised in CI; tightening avoids a
    silent runtime mismatch for consumers who happen to be on those older
    patch versions.
  - **Both packages**: replace the bare-string `author: "viuteam"` with an
    `author` object — `{ "name": "viu", "url": "https://github.com/viuteam" }`
    — so the npm package page shows "viu" (our display name) and links
    back to the GitHub org page (`viuteam`, the actual org slug).
  - **`LICENSE` (root and per-package)**: the MIT copyright holder is now
    `VIU AG` (the legal entity) instead of the GitHub org slug `viuteam`,
    so license-compliance scanners attribute the package correctly.

- [#3](https://github.com/viuteam/emporix-sdk/pull/3) [`e2f74db`](https://github.com/viuteam/emporix-sdk/commit/e2f74db04edb1d4250add83a4b8208bc33e326c7) Thanks [@amnael1](https://github.com/amnael1)! - Add @viu/emporix-sdk-react: provider, pluggable token storage, customer
  session, query hooks, cart mutations with optimistic updates, error helpers and
  SSR prefetch helpers. Core: expose EmporixClient.tenant for query-key namespacing.
