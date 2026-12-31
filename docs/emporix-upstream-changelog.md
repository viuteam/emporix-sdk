# Emporix Upstream Changelog (SDK sync log)

Tracks which Emporix changelog entries (<https://developer.emporix.io/changelog>) have been
folded into this SDK, and when. The machine-readable companion is
`packages/sdk/specs/.sync-manifest.json` (per-service `sha256` + `fetchedAt`); run
`pnpm -F @viu/emporix-sdk fetch:specs` to see `changed since last vendored: …`.

## 2026-12-30 — iam, schema, search-service: custom instance restrictions; customer: login and password status codes

Vendored by the daily sync in viuteam/emporix-sdk#524 (customer, iam,
import-service, schema, search-service). **0 new endpoints, 0 removed, 0
newly deprecated**, measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): customer 21/25,
iam 33/34, import-service 30/30, schema 31/31, search-service 15/15. The only
uncovered operations across all specs are the documented exclusions. One query
parameter default changed (see Behaviour); no new query parameters.

Upstream, both dated 2026-12-30 on <https://developer.emporix.io/changelog>:
«IAM, Schema, and Search Services - custom instance restrictions for user
groups» and «Customer Service - new status codes for login and password
requests». The import-service change only rewrites examples (`invoice` →
`document`).

### Facade changes

- **iam:** new type aliases `IamCustomInstanceRestriction` and
  `IamCustomInstanceRestrictionCondition`; JSDoc on `IamGroup`,
  `IamGroupCreate`, `IamGroupUpdate`, `iam.groups.create` and
  `iam.groups.update`.
  [schema.md](./schema.md#defining-restrictions-on-an-iam-group)
- **customer:** JSDoc on `customers.login`, `changePassword` and
  `requestPasswordReset`, plus two unit tests: the login `403` maps to
  `EmporixForbiddenError`, and a wrong-password `401` is replayed once under
  default anonymous auth. [auth.md](./auth.md#login-and-password-status-codes-since-the-2026-12-30-spec)
- **schema, search-service:** docs only.
  [schema.md](./schema.md#custom-instance-restrictions-since-the-2026-12-30-spec),
  [search.md](./search.md#custom-instance-restrictions-since-the-2026-12-30-spec)

### Fields and types

| Where | Field | Note |
|---|---|---|
| iam `GroupCreateRequest`, `GroupUpdateRequest` | `customInstanceRestrictions` | `CustomInstanceRestriction[] \| null`; on update `null`/missing keeps, `[]` clears |
| iam `GroupsQueryDocument` (`IamGroup`) | `customInstanceRestrictions` | missing when none, or when read with only `iam.group_read_own` |
| iam | `CustomInstanceRestriction`, `CustomInstanceRestrictionCondition`, `CustomInstanceRestrictionField` | new schemas; condition is `in: string[]` or `is: "CURRENT_USER" \| "THIS_GROUP"` |
| customer `PostCustomerAuthenticateCustomerErrors` | `403` added | inactive or on-hold customer with the correct password |
| customer `PostCustomerRequestResetPasswordErrors` | `404` removed | unknown email now `204` |
| search-service `search` errors | `503` added | restrictions unavailable or index building |
| schema instance operations | `403`/`404`/`409`/`503` error types | new response components; no request or response body field changed |

### Behaviour

- **customer: login and password status codes.** A locked account and an
  account without a password now answer `401` on login and password change
  (previously `403` and `400`); all wrong-credential cases share one `401`
  body. An inactive or on-hold customer with the correct password still gets
  `403`. `POST …/password/reset` answers `204` for an unknown email (was
  `404`) and for an inactive customer (was `403`), and sends no email then.
- **SDK consequence, pre-existing but now costly:** `customers.login` with the
  default anonymous auth replays a `401` once after re-authenticating, so a
  wrong password counts twice toward the new temporary lock; passing
  `opts.anonymousToken` avoids it. `changePassword` behaves the same way when a
  customer-token refresher is registered. Documented and pinned by a test, not
  changed — changing the core `401` handling is its own decision.
- **iam: `customInstanceRestrictions` on groups.** Limit which custom instances
  of a type group members can view and manage; widest access wins per type,
  separately for viewing and managing; predefined groups cannot be restricted;
  incompatible with `b2b.legalEntityId`. `PUT /groups/{groupId}` can answer
  `409` without `metadata.version` when the body sets restrictions or a legal
  entity. `POST /groups` and `PUT /groups/{groupId}` now list
  `iam.group_manage` (was `iam.group_read`, a spec defect). A user's scope
  list can contain internal restriction scopes that grant nothing.
- **schema: restricted users.** Lists and counts only contain viewable
  instances; single reads answer `404` for invisible ones; writes answer `403`
  (viewable) or `404` (not viewable) and change nothing; `DELETE` of a
  missing id stays `204`; bulk writes report per item in the `207`; `503` when
  restrictions cannot be checked. Service tokens — the SDK default — are not
  restricted.
- **schema: `validateReferences` default on bulk patch** is now documented as
  `false` (was `true`), matching bulk create and upsert. The SDK sends
  `validateReferences` on none of the seven instance writes, so the server
  default always applies — a pre-existing gap, left for a deliberate
  signature change.
- **search-service:** restricted fields become case-insensitive for filters
  and sorting for **all** users after the automatic rebuild, and stay so; `503`
  while restrictions cannot be checked or the index builds.

All unverified against a live tenant.

## 2026-12-28 — customer: token exchange with `jwks_uri`, new `502`

Vendored by the daily sync in viuteam/emporix-sdk#518 (customer). **0 new
endpoints, 0 removed, 0 newly deprecated**, measured by mapping operations on
path literal (`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`):
customer 21/25, the four uncovered being the documented exclusions (anonymous
login/refresh in the auth core, `PATCH` `/me` and `/me/addresses/{addressId}`
sent as `PUT`). No new query parameters on any operation.

Upstream: «Customer Service, support for `jwks_uri` in token exchange», dated
2026-12-28 on <https://developer.emporix.io/changelog>.

### Facade changes

- **customer:** JSDoc on `customers.exchangeToken` (the `502` and key caching).
  [auth.md](./auth.md#signing-keys-from-jwks_uri-since-the-2026-12-28-spec)

### Fields and types

| Where | Field | Note |
|---|---|---|
| customer `PostCustomerExchangeAuthtokenErrors` | `502: { error?, message? }` | only error-type change; no request or response field moved |

### Behaviour

- **customer: `POST /customer/{tenant}/exchangeauthtoken`.** A `tokenExchange`
  config entry can now name a `jwks_uri` (with `issuer` and `audience`, added
  through Emporix Support). The subject token is verified against the IdP's
  current signing keys from that address, so key rotation needs no config
  change. If the keys cannot be loaded the call answers `502` with
  `error: "token_exchange_keys_unavailable"` (surfaced as
  `EmporixServerError`, not retried because it is a `POST`). Keys are cached:
  a token signed with a newly rotated key can be rejected until the cache
  expires. Entries without `jwks_uri` are unaffected.

All unverified against a live tenant.

## 2026-12-24 — schema: text length limits; ai-service: who matches `requiredScopes`; spec corrections in six more

Vendored by the daily sync in viuteam/emporix-sdk#518 (ai-service, catalog,
category, fee, price, product, schema, tax-service). **0 new endpoints, 0
removed, 0 newly deprecated**, measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): ai-service
57/57, catalog 7/7, category 26/26, fee 18/18, price 30/30, product 18/18,
schema 31/31, tax-service 6/6. The only uncovered operations across all specs
are the documented exclusions. No new query parameters on any operation.

Upstream: «Schema Service: `minLength` and `maxLength` for `TEXT` attributes»,
dated 2026-12-23 on <https://developer.emporix.io/changelog>. The ai-service
and product changes have no changelog entry of their own; they are visible
only in the spec.

### Facade changes

- **schema:** JSDoc on `schemas.updateSchema` (versioned limits).
  [schema.md](./schema.md#text-length-limits-since-the-2026-12-23-spec)
- Everything else: none. The facade types alias the generated ones.

### Fields and types

| Where | Field | Note |
|---|---|---|
| schema `SchemaAttribute`, `SchemaAttributeArrayType` | `minLength`, `maxLength` | `number \| null`, `0`–`2147483647`; only on non-localized `TEXT` |
| schema parse response (`SchemaFileAttributeResponse`, `SchemaFileAttributeArrayType`) | `minLength`, `maxLength` | returned when the file sets them |
| product `SalePricesData` / `SalePrice` | `salePrices[]`, `salePriceAmount` | the documented `salePricesData` mixin is now `{ salePrices: SalePrice[] }` (was a bare array) and `salePricesAmount` is now `salePriceAmount`, required. Not exported by the SDK and referenced by no product type, so no TypeScript change for callers |
| product template create / update | `Content-Language` | own parameter (`HeaderContentLanguageTranslations`), example `*`; same rules |

### Behaviour

- **schema: text length limits.** Values outside `minLength` / `maxLength`
  answer `400` on create or update of entities whose service validates mixin
  values. A limit on a localized attribute, on an `ARRAY` / `OBJECT` itself, or
  `minLength > maxLength` answers `400`. An entity is validated against the
  schema version its `metadata.mixins` URL names, so a changed limit applies
  only after the URL moves to the new version.
- **ai: `requiredScopes`.** The spec now states that `employee` matches only a
  signed-in employee with `ai.agentexecution_manage`, not a service token (it
  previously named only the scope, so this may be a clarification rather than
  a change); `integration` matches a
  service token with that scope. Agents triggered by commerce events should
  leave `requiredScopes` empty. A non-empty `eventScopes` replaces the default
  access of the built-in domain tools. [ai.md](./ai.md#requiredscopes-and-commerce-event-agents-since-the-2026-12-24-spec)
- **fee:** the item-fee create body was declared as `application:json`; now
  `application/json`. The facade already sends JSON.
- **catalog, category:** the `Accept-Language` description no longer says
  «properties used to sort the results». Examples of `Content-Language` /
  `Accept-Language` in catalog, category, fee, price and tax-service now show
  a single value. No behaviour change.

All unverified against a live tenant.

## 2026-12-21 — quote: messages on quotes in progress; ai-service: Emporix documentation tool; tighter types in seven specs

Vendored by the daily sync in viuteam/emporix-sdk#515 (ai-service, cart,
product, quote, schema, search-service, webhook). **0 new endpoints, 0 removed,
0 newly deprecated**, measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): ai-service
57/57, cart 25/25, product 18/18, quote 13/13, schema 31/31, search-service
15/15, webhook 18/18. The only uncovered operations across all specs are the
documented exclusions. No new query parameters on any operation.

Upstream, dated 2026-12-21 on <https://developer.emporix.io/changelog>:
«Quote Service - messages on quotes in progress», «AI Service - built-in
Emporix documentation tool» and «AI, Product, and Quote Services - more
precise types and values in API references». The schema, search-service,
webhook and cart changes have no changelog entry of their own; they are
visible only in the spec.

### Facade changes

- **quote:** JSDoc on `quotes.update` (messages, `QUOTE_NOT_OPEN_FOR_CUSTOMER`).
  A test sends `ADD /message` and an `/items/{id}/price` path with a real id
  without a cast. [quote.md](./quote.md#messages-on-a-quote-in-progress-since-the-2026-12-21-spec)
- Everything else: none. The facade types alias the generated ones.

### Fields and types

Arrived with the sync through the type aliases. Rows marked **narrowing** can
break code that compiled against the previous spec:

| Where | Field | Note |
|---|---|---|
| quote `QuoteUpdate[number].path` | `path` | `string` (was a union of literal templates like `"/items/{itemId}"`); real paths no longer need a cast |
| quote `QuoteUpdateValues` | `QuoteAddMessage` `{ value }` | value of `ADD /message`; 1–500 characters |
| quote `QuoteHistoryEntry` | `newValue` / `previousValue` | may be `QuoteHistoryComment` `{ employeeComment }` for `/comment` entries |
| quote error body | `errorCode` | new value `QUOTE_NOT_OPEN_FOR_CUSTOMER` |
| quote `QuoteItemReference` (items of `QuoteItemIds`) | `itemId` | now required |
| ai `LlmBaseProvider` | `baseProvider` | **narrowing:** `openai` / `google` / `anthropic` (was uppercase); input is case-insensitive, responses are lowercase |
| ai `llmConfig` (request and response) | `temperature` | `0.0` added to the allowed values |
| ai `CommerceEventsTriggerConfig` | `events` | **narrowing:** `string[]`, at least one, unique (was `string`) |
| ai `AgentNativeToolsResponse` | `DocumentationNativeToolResponse` | built-in `emporix_documentation` tool; `FileNativeToolResponse` is now a flat `{ id, name, type, enabled }` and `FileNativeToolConfig` is gone |
| product `bundledProducts[].amount` | `amount` | `number` > 0, fractional allowed (was integer; same TS type) |
| schema `ErrorResponse` | `schemaId`, `fileDetails` | **narrowing:** `id` renamed to `schemaId` on `404`; `fileDetails` on a `validateSchemaFile` `400` |
| schema `BulkResponseEntry` | `id`, `errors[].field`, `errors[].type` | id of the processed instance; more error detail |
| schema array attribute type | `precision` | step for `DECIMAL` array items; default `0.01` |
| search-service `QueryNode` | `and`, `or` | `minItems: 1` (no TS change) |
| webhook `HttpConfig` / `EventConfiguration` | `destinationUrl`, `eventType` | **narrowing:** now required; `configuration` required on create and replace |
| cart | deprecated price fields | the existing deprecations now also mark the `allOf` members; no type change |

### Behaviour

- **quote: messages.** `ADD /message` works only on an `IN_PROGRESS` quote and
  must be the only op in its request; otherwise `400`. A customer can no longer
  change the status of an `IN_PROGRESS` quote (`400`,
  `QUOTE_NOT_OPEN_FOR_CUSTOMER`); customer status changes need `OPEN`.
  `REPLACE /comment` by a customer answers `403`. History reports a message
  as `ADD /comment` with `newValue.employeeComment` and the author's `userType`.
- **ai:** a tool created with the reserved id `emporix_documentation` answers
  `400`. Unknown commerce event names in a trigger answer `400`.
- **webhook:** once an event type has `eventsConfiguration` entries, its events
  go only to those entries, not to the root `destinationUrl`.

All unverified against a live tenant.

## 2026-12-18 — ai-service: requests handed to another agent

Vendored by the daily sync in viuteam/emporix-sdk#513 (ai-service).
**0 new endpoints, 0 removed, 0 newly deprecated**, measured by mapping
operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): ai-service
57/57. The only uncovered operations across all specs are the documented
exclusions. No new query parameters on any operation.

Upstream: «AI Service - requests handed to another agent», dated 2026-12-18 on
<https://developer.emporix.io/changelog>.

### Facade changes

- **ai:** `ChatResponse` is a hand-written interface, not an alias, so the new
  `routedBy` did not arrive with the sync — added as an optional field. JSDoc
  on `chat`, `chatAsync`, `chatStream`, `upsertAgent` and `templates.clone`
  describes the routing and reserved-id behaviour.
  [ai.md](./ai.md#requests-handed-to-another-agent)

### Fields

Arrived with the sync through the type aliases:

| Where | Field | Note |
|---|---|---|
| ai `AgentFromTemplate` (`templates.clone` body) | `id` | id of the agent to create; omitted, generated or set to the template's reserved id |
| ai `AgentRequestLog` | `routedBy` | agent that handed the request on; `triggerAgentId` is then the agent that answered |
| ai `AgentSessionLog` | `routedBy` | agent that handed at least one request of the session on; `triggerAgentId` is then the same agent |
| ai stream payloads (generated `ChatStreamRoutingData`, `ChatStreamDoneData`) | `routing` event, `routed_by` | not exported by the SDK; `chatStream` yields raw `data` strings |

### Behaviour

- **ai: `chat` returns `502`** when the request was to be handed to another
  agent but none could be selected; `chatStream` sends an `error` payload with
  `code: "ROUTING_FAILED"` followed by `done`.
- **ai: `chatAsync` returns `400`** for agents that support only `chat` and
  `chat-stream`, such as `ai-assistant`; no job is created.
- **ai: reserved agent ids.** A template can reserve an agent id
  (`ai-assistant`). `templates.clone` with a different `id`, or the reserved id
  sent to another template, returns `400`; cloning when the reserved agent
  exists returns `409`. `upsertAgent` cannot create a reserved id (`400`).
- **ai: feature-gated templates** are listed only for tenants with the
  feature, and cloning one elsewhere returns `404`.
- The spec's `400` / `404` responses on `templates.list` and `templates.clone`
  previously pointed at the `401` / `403` descriptions; corrected upstream.

All unverified against a live tenant.

## 2026-12-17 — ai-service: agent sessions bound to their owner; customer-service: `bcrypt` legacy hashes

Vendored by the daily sync in viuteam/emporix-sdk#510 (ai-service,
customer-service). **0 new endpoints, 0 removed, 0 newly deprecated**,
measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): ai-service
57/57, customer-service 19/19. The only uncovered operations across all specs
are the documented exclusions. No new query parameters on any operation.

Upstream: «AI Service - agent sessions bound to their owner», dated
2026-12-17 on <https://developer.emporix.io/changelog>. The `bcrypt` value
has no changelog entry of its own; it is visible only in the spec.

### Facade changes

- **ai:** JSDoc only — `chat`, `ChatOptions.sessionId`, the attachment
  options and `AgentSessionLog` describe session ownership.
  [ai.md](./ai.md#who-may-continue-a-session)
- **customer-admin:** none; `AdminCustomerLegacyAuth` aliases the generated
  type and accepts `"bcrypt"` already.
  [customer-admin.md](./customer-admin.md#bulk-customer-import)

### Fields

Nothing to build — the facade types alias the generated ones, so these arrived
with the sync:

| Where | Field | Note |
|---|---|---|
| ai `AgentSessionLog` (`logs.listSessions` / `getSession` / `searchSessions`) | `owner` | caller who started the session; omitted when there is none |
| ai `ModifiedBy.type` (agent `metadata.modifiedBy`, session `owner`) | `ANONYMOUS` | new enum value, used only for session owners; code that switches exhaustively over `type` must handle it |
| customer-service `LegacyAuth.algorithm` | `bcrypt` | new enum value next to `hybris-sha512-uid-salt` |

### Behaviour

- **ai: a session belongs to the caller that first sent its `session-id`.**
  Later `chat`, `chatAsync`, `chatStream`, `uploadAttachment` and
  `reuseAttachment` calls must come from the same customer, employee or
  anonymous storefront session; a customer logging in with that anonymous
  token may continue it; sessions started with an API client token accept any
  API client token of the tenant; sessions started by a commerce event cannot
  be continued. Anyone else gets `403` («The session is not available for
  this caller»). The SDK's chat methods default to the service token, so a
  storefront mixing service and shopper auth in one session now fails.
  Unverified against a live tenant.
- **ai: `ModifiedBy.id`** is now documented per type: customer ID, employee
  user ID, anonymous session ID (`ANONYMOUS`) or API client ID (`EXTERNAL`
  session owner); it was previously described as the `Hybris-User-Id` header.

## 2026-12-15 — price: `restrictions` visible only with a price scope; customer, customer-service: read-only mixin properties

Vendored by the daily sync in viuteam/emporix-sdk#506 (customer,
customer-service, price). **0 new endpoints, 0 removed, 0 newly deprecated**,
measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): price 30/30,
customer-service 19/19, customer 21/25. The four uncovered customer
operations are the documented exclusions (anonymous login/refresh in the auth
core, `PATCH /me` and `PATCH /me/addresses/{id}` served by the facade's
`PUT`). The only spec text that changed is operation descriptions; the
generated diff is two JSDoc lines in `price/types.gen.ts`.

Upstream: «Price Service - restrictions visible only with a price scope»
(major change) and «Customer Service - read-only mixin properties», both
dated 2026-12-15 on <https://developer.emporix.io/changelog>.

### Facade changes

- **price:** `prices.list(query, options, auth)` and
  `prices.get(id, options, auth)` take a new `PriceReadOptions` with
  `vendorId`, sent as the `vendor-id` header. Without it a vendor-scoped token
  cannot get `principals` / `priceListId` back. The header is described in the
  spec's prose only, not declared as a parameter. The two-argument calls keep
  working. Unverified against a live tenant.
  [pricing.md](./pricing.md#reading-prices--who-sees-restrictions)
- **customer, customer-admin:** JSDoc only.

### Fields

None added or removed.

### Behaviour

- **price: `restrictions.principals` and `restrictions.priceListId`** are
  returned on `GET /prices` and `GET /prices/{id}` only to tokens with
  `price.price_read` / `price.price_manage`, or vendor-scoped tokens that send
  a non-empty `vendor-id`. Everyone else sees only `siteCodes` and `validity`.
  A missing `principals` does not mean the price is valid for everyone. No code
  in this repo reads those fields from a price.
- **customer (storefront): read-only mixin properties.** `signup`, `update`,
  `addresses.add` and `addresses.update` are rejected whole when they set or
  change a mixin property marked `readOnly` in its schema; the stored value is
  accepted on updates. The spec does not name the status code.
- **customer (storefront): `contactEmail`** cannot be removed through
  `update` once set; changing it is allowed.
- **customer-service (admin): read-only mixin properties.** Restricted only
  for tokens with `customer.customer_manage_own` and without
  `customer.customer_manage` (B2B company admins). The default service token
  is not affected. [customer-admin.md](./customer-admin.md#read-only-mixin-properties)

## 2026-12-11 — import-service: JSON files, monthly limit, customer targets, waiting records; ai-service: `additionalParams` allowlist

Vendored by the daily sync in viuteam/emporix-sdk#502 (ai-service,
import-service). **0 new endpoints, 0 removed, 0 newly deprecated**, measured by
mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): import-service
30/30, ai-service 57/57. The only uncovered operations are the documented
exclusions. No new query parameters on any operation.

Upstream: four Import Service entries dated 2026-12-11 on
<https://developer.emporix.io/changelog> («JSON files and JSON in source
fields», «monthly import limit and switched-off tenants», «customer and client
management targets», «records that wait for their references»).

### Facade changes

None in code. JSDoc on `ImportService` corrected where it had become wrong:
`triggerRun` said «no `429` any more», `listRunDiagnostics` said no row is a
failure, `uploadStreamFile` said CSV only. Tests now pin the `429` (surfaced
once, not retried) and the switched-off `403` (a plain `EmporixForbiddenError`,
not an `EmporixInsufficientScopeError`).

### Fields

Nothing to build. The facade types alias the generated ones, so these arrived
with the sync:

| Where | Field | Note |
|---|---|---|
| import-service: `ImportLicense` | `maxEntitiesPerMonth`, `monthlyUsage`, `enabled` | `monthlyUsage` carries `month`, `used`, `limit`, `remaining`, `percentUsed`, `exhausted`, `resetsAt`; `remaining`/`percentUsed` are `null` without a limit |
| import-service: run and run stream | `waiting` | part of the counter reconciliation; `0` on a run that finished `SUCCEEDED` or `PARTIAL` |
| import-service: run stream | `waitingPasses` | not part of the reconciliation |
| import-service: stream | `jsonColumns` | draft-mapping property; saved and published with the mappings, not by a stream update |
| import-service: `ImportDiagnosticRecord` | `waitingFor` | `MISSING_REFERENCE` rows only |
| import-service: `ImportDiagnosticKind` | `MISSING_REFERENCE` | new enum value, also accepted as the `kind` filter |

### Behaviour

- **import-service: monthly limit.** Once `maxEntitiesPerMonth` is used up, a
  real `triggerRun` and every `retryRun` answer `429`. Dry runs and delete-only
  runs are still accepted. A run that hits the limit part-way finishes
  `PARTIAL`; one queued before and started after finishes `ABORTED`. The SDK
  does not retry it (POST). [import.md](./import.md#monthly-limit-and-a-switched-off-tenant)
- **import-service: switched-off tenant.** `enabled: false` on `getLicense`;
  every other call answers `403` with a `details` entry `field:
  "importToolDisabled"`.
- **import-service: JSON files** (one document or JSON Lines) and `jsonColumns`
  for JSON text inside any source field. The upload does not check the format;
  the run fails with `CONFIGURATION` instead. [import.md](./import.md#json-files)
- **import-service: new writers** `emporix.customer`, `emporix.customerAddress`,
  `emporix.legalEntity`, `emporix.location`, `emporix.contactAssignment`;
  product and category writers now also work in `FAN_OUT` streams.
- **import-service: waiting records.** Records referencing a not-yet-written
  record wait and are retried in end-of-run waiting passes; those still missing
  fail with the new error code `MISSING_REFERENCE`, unapplied links with `LINK`.
- **ai-service:** top-level keys of `llmConfig.additionalParams` are checked
  against a per-provider allowlist; any other key answers `400`. A stored agent
  with such keys still runs (keys ignored), but an update that keeps them
  answers `400`. [ai.md](./ai.md#llmconfigadditionalparams-is-checked-per-provider)

All of the above is unverified against a live tenant.

## 2026-12-09 — order-v2 transitions, search `queries`, schema restructuring in 13 specs

Vendored by the daily sync in viuteam/emporix-sdk#499 (ai-service, configuration,
customer-segment, import-service, label-service, order-v2, product, quote,
schema, search-service, sequential-id, shipping, webhook).
**0 new endpoints, 0 removed, 0 newly deprecated**, measured by mapping
operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`). The only
uncovered operations are the documented exclusions.

Most of the diff is upstream restructuring: inline schemas extracted into named
types (`CategoryTreeNode`, `BundledProduct`, `SalePrice`, `ProductMediaFile`,
`QuoteHistoryEntry`, `PlaceholderDefinition`, `StreamOrder`,
`FileUploadLimits`, `BulkResponseEntry`, …) and `oneOf` unions flattened into
one base type plus per-discriminator variants (ai-service `LlmConfigRequest` /
`LlmConfigResponse`, `RagEmporixEmbeddingConfigRequest` / `…Response`,
`AgentTrigger`, `ChatArtifact`; webhook `WebhookConfigCreation` /
`WebhookConfigUpdate`). No wire format changed.

### Facade changes

- **search-service**: the spec now types `queries` (direct search and saved
  search) as a single `QueryNode`; the `Array<QueryNode>` alternative is gone
  from the schema although the prose still says the API accepts an array as
  shorthand for an `or` group. Taken as-is, this broke every caller passing an
  array, including the SDK's own test. `SearchInput` and `SavedSearchInput` now
  override `queries` to `SearchQueryNode | SearchQueryNode[]`, so existing calls
  still compile. Docs and examples switched to the single-node form.

### Fields

Nothing to build. The facade types alias the generated ones, so these arrived
with the sync:

| Where | Field | Note |
|---|---|---|
| customer-segment: category tree | `parentId` | present on subcategories; `subcategories` is now typed recursively instead of `unknown` objects |
| configuration: `BaseConfiguration.value` | type | now `unknown` (was a union). The facade's `Configuration<T>` already overrides `value`, so nothing changes for callers |
| webhook: `WebhookConfigDraft` (`WebhookConfigCreation`) | `provider` | now required (was optional); the variant types narrow `configuration` by `provider` |
| ai-service: agent `llmConfig` (request) | `token` | no longer required by the type; the prose still requires it for `openai`, `google`, `anthropic` |
| ai-service: `ExpandableTokenResponse`, `ExpandableOAuthResponse` | type | no longer a union with the bare `{ id }` reference |
| ai-service: chat stream tool result | `output` | now `unknown` (was object or array) |

### Behaviour

- **order-v2**
  ([changelog](https://developer.emporix.io/changelog), 2026-12-09): a
  `CONFIRMED` order offers `SHIPPED`, `COMPLETED` and `DECLINED` whether or not
  it has shipment data. Customers can decline from `CREATED` **or** `CONFIRMED`
  (before: only `CREATED`). On the employee transition endpoint
  (`salesOrders.transition`), sending the current status answers `204` without
  a change, and a status that is not an available transition answers `403`.
  Transition table in [orders.md](./orders.md#status-lifecycle).
- **search-service**: `boost` is allowed only on a single query, not on an
  `and` or `or` group, and no longer has a schema default (the service still
  uses 1 when it is omitted).
- **product**: at most one entry of `salePricesData` can be enabled (was «should»).
- **shipping**: in the `207` bulk response of delivery-time creation, each
  item's `code` can differ from the status of the whole response.

## 2026-12-08 — site-scoped customer accounts (`customerAccountScope: SITE`)

Vendored by the daily sync in viuteam/emporix-sdk#496 (cart, checkout, customer,
customer-segment, customer-service, order-v2, quote, session-context), from
upstream emporix/api-references
[#696](https://github.com/emporix/api-references/pull/696), merged 2026-12-08.
**0 new endpoints, 0 removed, 0 newly deprecated**, measured by mapping
operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`). The only
uncovered operations are the documented exclusions.

The tenant configuration key `customerAccountScope` (`TENANT` by default,
or `SITE`) decides whether one email address has one account per tenant or one
per site. In `SITE` scope every new customer gets an immutable owning site,
`siteCode`, and the customer token carries it. Guide: [auth.md](./auth.md#site-scoped-customer-accounts-customeraccountscope-site).

### Facade changes

New parameters on covered paths. Without them, a `SITE` tenant could not be
used from the SDK at all:

- **customer**: `customers.login` takes `LoginInput` (alias of the generated
  `PasswordAuthentication`) instead of a hand-written `{ email, password }`, so
  `siteCode` reaches the body. Existing callers still compile.
- **customer**: `customers.socialLogin` and `customers.exchangeToken` forward a
  new optional `siteCode` query parameter.
- **cart**: `carts.getCurrent` no longer requires `siteCode` (the spec made the
  query parameter optional). When it is omitted, Emporix uses the customer's
  owning site, otherwise the tenant's default site. The `opts` argument itself
  is now optional.

### Fields

Nothing to build. The facade types alias the generated ones, so these arrived
with the sync:

| Where | Field | Note |
|---|---|---|
| customer: `CustomerSignupInput` | top-level `siteCode` | required in `SITE` scope, `400` in `TENANT` scope. `customerDetails.siteCode` is always `400` |
| customer: `PasswordResetRequestInput` | `site` | required in `SITE` scope; selects the account. Also picks `customer.passwordreset.redirecturl.{site}` |
| customer: `ResendActivationInput` | `siteCode` | required in `SITE` scope |
| customer: `Customer`, `CustomerUpdateInput` | `siteCode` | returned only for a customer with an owning site. Immutable: a different value or `null` answers `400` |
| customer: `CustomerTokenValidation` | `siteCode` | the token's site; an empty string for a token without one |
| customer-service: `customerAdmin` create / upsert / import | `siteCode` | same rules as signup. `q=siteCode:null` finds customers without an owning site |

### Behaviour

- **customer / customer-service**: `preferredSite` always equals the owning
  site; a different value or `null` answers `400`. Signup, login, password
  reset, activation resend and admin customer creation can answer `503` when
  the scope configuration or site settings cannot be read.
- **cart**: carts on a site other than the customer token's site answer `403`
  (except for `cart.cart_manage`) on reads, item and address writes, and merge.
  `create` sets an omitted `siteCode` to the owning site and rejects another
  one with `400`. `update` ignores `siteCode` in the body. `changeSite` cannot
  move a cart away from the customer's owning site (`400`).
- **checkout**: a cart or quote on another site than the token answers `403`.
  A guest checkout with the email of an existing customer is checked against
  the scope (`TENANT`: customers without an owning site; `SITE`: customers of
  the cart's site).
- **order-v2**: the customer order list is limited to the token's site. Reads,
  transitions and status changes for an order on another site, or on none,
  answer `403`. Admin create and update reject a `siteCode` that differs from
  the customer's owning site with `400`.
- **quote**: a customer with an owning site can only be the customer of a
  quote for that site (`400` otherwise, also through the `/customerId` PATCH).
  `customerEmail` is resolved according to the scope.
- **customer-segment**: changing a segment's `siteCode`, or assigning a
  customer, answers `400` when an assigned customer has a different owning
  site. Bulk variants report it per item in the `207`.
- **session-context**: updating a session of a customer with an owning site
  answers `400` for a different `siteCode`. A missing `siteCode` is filled with
  the owning site.

## 2026-12-07 — price, customer-segment, shopping-list, approval, payment, restrictions

Vendored by the daily sync in viuteam/emporix-sdk#493 (12 services), from
upstream emporix/api-references
[#692](https://github.com/emporix/api-references/pull/692) (price match/search
responses), [#691](https://github.com/emporix/api-references/pull/691)
(shopping-list timestamps),
[#685](https://github.com/emporix/api-references/pull/685) (approval PATCH ops),
[#686](https://github.com/emporix/api-references/pull/686) (payment mode by id),
[#636](https://github.com/emporix/api-references/pull/636) (segment product
exclusion) and [#703](https://github.com/emporix/api-references/pull/703)
(restriction descriptions), all merged 2026-12-07. **0 new endpoints, 0
removed, 0 newly deprecated**, measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`). Every changed
service is fully covered. The only uncovered operations are the documented
exclusions.

### Facade fix

- **price**: the spec now names the matched item `itemId` (with a localized
  `name`), the way the API has always returned it, and drops `itemRef`. Before
  this change, `PriceService` had worked around the old name with
  `Omit<MatchResponse, "itemRef">` and `raw.itemRef`. With the old name gone,
  `@viu/emporix-sdk` no longer compiled. `PriceMatch` now builds on the
  generated `itemId`. The deprecated `itemRef` mirror is still filled in, and a
  row that carries only `itemRef` still gets an `itemId`.

### Fields

Nothing to build. The facade types alias the generated ones, so these arrived
with the sync. They did need documenting:

| Where | Field | Note |
|---|---|---|
| customer-segment: `SegmentItemInput` / `SegmentItemBulkInput` (`ItemAssignmentUpsert*`) | `mode?: "INCLUDE" \| "EXCLUDE"` | new: excludes a product from a segment. When omitted, the assignment is stored as `INCLUDE`. `EXCLUDE` is for products only |
| customer-segment: `SegmentItem` (`ItemAssignmentResponse`) | `mode` (required) | always returned. An assignment stored without `mode` reads as `INCLUDE` |
| customer-segment: `SegmentMatchInput` (`Match`) | `siteCode` replaces `site` | a spec correction. Code that sends `site` stops compiling |
| shopping-list: item and list `metadata` | `createdAt` / `modifiedAt` are ISO 8601 strings | were documented as `{ epochSecond, nano }` objects |
| price: `PriceMatch` | `itemId.name`, `metadata.mixins`. `metadata.version` is now `number` | `mixins` and `metadata.mixins` are returned only for catalog prices, not for prices from price lists |
| approval: PATCH operations | `op` also accepts `ADD` / `REMOVE` / `REPLACE` | lower case is the documented form. Upper case is kept for backward compatibility |
| payment: `paymentModes.getMode` | response is a single mode | the facade already typed it as one `PaymentMode` |

### Behaviour

- **price**: `match` / `matchByContext` return one entry per item that has a
  price. Items without a price are left out of the response; they are not an
  error.
- **customer-segment**: in `match`, a product assigned with `EXCLUDE` does not
  match that segment, even if a category of the segment contains it. In a bulk
  upsert, a category item with `EXCLUDE` gets a per-item `400` inside the `207`,
  and an unknown `mode` rejects the whole request with `400`. Item-assignment
  lists can filter with `q=mode:EXCLUDE`. Assignments stored without `mode` do
  not match `q=mode:INCLUDE`.
- **restrictions** (cart, customer, legal entity, order, quote, return, IAM
  group): the descriptions now say how each entity's `restriction` is set at
  creation and who may change it. A restriction-limited scope (for example
  `order.order_read--DE#AT`) hides entities *without* a restriction and answers
  `404` for them. Restriction-aware scopes are generated only from predefined
  access controls, never from custom ones. This is documentation of existing
  behaviour; nothing changed in the facades.

## 2026-12-04 — cart, order-v2: `taxAggregate.lines` is an array, execute body not nullable

Vendored by the daily sync in viuteam/emporix-sdk#489, from upstream
[emporix/api-references#694](https://github.com/emporix/api-references/pull/694)
(COP-7560, merged 2026-12-04). **0 new endpoints, 0 removed, 0 newly
deprecated** — measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): `cart` 25/25
and `order-v2` 19/20 covered, the one uncovered operation being the documented
`HEAD /order-v2/{tenant}/salesorders` exclusion. Schema corrections only; no
facade change.

### Fields

| Where | Field | Note |
|---|---|---|
| cart — `Cart.calculatedPrice` (`CartCalculatedPrice`) | `taxAggregate.lines` is now `Array<…>`, was a single object | a spec correction: the description always said "a list of tax values grouped by `taxCode` and `taxRate`". Code that read `lines.taxValue` stops compiling; iterate the array instead |
| order-v2 — `calculatedPrice` (`OrderCalculatedPrice`) | `taxAggregate.lines` is now `Array<…>` | same correction as cart |
| cart — `CartCommandResult` (`ExecuteCommandResult`) | `data` no longer includes `null` | it is an object, an array, or absent (204); the facade JSDoc already said "absent for a 204" |

### Behaviour

None. The execute request and response bodies gained `title`s on their
`oneOf` branches (`Single request body`, `Batch request body`, `Single response
body`, `List response body`), which changes no generated type.

## 2026-12-04 — quote, brand/catalog/label, import-service: incomplete quotes, quote send, mixins

Vendored by the daily sync in viuteam/emporix-sdk#484 (27 services, most of
them whitespace-only). **1 new endpoint, 2 removed, 0 newly deprecated** —
measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): `quote` 13/13
covered after this change, and the remaining uncovered list is exactly the
documented exclusions.

### Endpoints

- **quote** — new `POST /quote/{tenant}/quotes/{quoteId}/send`
  (`quote.quote_manage`): emails a quote in `IN_PROGRESS`, with its PDF, to the
  customer without changing it. SDK: added `client.quotes.send`. Unverified
  against a live tenant.
- **indexing-service**, **ai-rag-indexer** — the two deprecated reindex
  endpoints are gone from the vendored specs; the SDK already removed their
  facades (see the entry below).

### Fields

Nothing to build — the facade types alias the generated ones, so these arrived
with the sync. They did need documenting:

| Where | Field | Note |
|---|---|---|
| quote — `Quote` | `incompletePricing` | read-only, `true` while any item has no price |
| quote — `Quote.items[]` | `itemId` (was documented as `id`), `priceStatus` (`MISSING` / `PRICED`) | `price` may be absent or `null` |
| quote — `Quote.items[].price` | `priceListId`, `currency`, `includesTax` | |
| quote — `Quote` | `billingAddress`, `shippingAddress` nullable | absent or `null` on a quote without addresses |
| quote — `Quote.shipping` | `taxRate` | |
| quote — `QuoteDraft` | `billingAddressId`, `shippingAddressId`, `items[].price`, `items[].quantity.unitCode` no longer required | see Behaviour |
| quote — `QuoteDraft.shipping` | now `QuoteShippingRequest` | `value`, `methodId`, `zoneId`, `shippingTaxCode` all required |
| quote — update status | `value` is an enum | `OPEN`, `IN_PROGRESS`, `ACCEPTED`, `DECLINED`, `DECLINED_BY_MERCHANT` |
| quote — error body | `errorCode` | `QUOTE_ITEMS_WITHOUT_PRICE`, `QUOTE_ADDRESS_MISSING`, `QUOTE_ITEMS_WITHOUT_TAX_CLASS` |
| quote — update paths | `/customerReference`, `/customerComment` | |
| brand, catalog, label | `mixins`, `metadata.mixins` | mixin support (Emporix changelog 2026-12-03) |
| schema | type enum gains `CATALOG`, `BRAND`, `LABEL`, `CLASSIFICATION` | reserved for custom schema type ids |
| import-service | `recordsPath`, `recordsAtRoot` on HTTP/XML streams | where the records sit in the response |
| approval-service | `amount` on prices, `itemYrn` on items removed | deprecated; use `netValue`/`grossValue`/`taxValue` and `itemId` |
| ai-rag-indexer | `name`, `description` on `MetadataFilter` removed | no SDK code reads them |
| category | list/search categories `200` is `CategoryList` (an array), was `Array<CategoryList>` | a spec correction; the facade already typed it as one array |

### Behaviour

- **Quotes can be incomplete** (Emporix changelog 2026-12-04). Items may have no
  price; with `legalEntityId`, a quote may have no addresses (send both address
  ids or neither) and is then calculated net only. Moving to `OPEN` or
  `ACCEPTED` fails with `400` plus `errorCode` until the quote is complete.
- **External prices need a scope.** Every create or update that touches an
  `EXTERNAL` price needs `quote.quote_manage_external_prices` or
  `cart.cart_manage_external_prices`, otherwise `403`.
- **Employee status changes.** An employee may move a quote from `CREATING` or
  `OPEN` to `IN_PROGRESS` with an optional `quoteReasonId`; the service-set
  statuses `AWAITING`, `CREATING` and `EXPIRED` cannot be requested (`400`).
- **Legal entity without locations** can be linked to a quote with addresses;
  the quote's addresses are then removed. Sending an address in the same
  request fails with `400`.

Details and examples: `docs/quote.md`.

## 2026-12-04 — indexing-service, ai-rag-indexer: deprecated reindex endpoints removed

Upstream [emporix/api-references#682](https://github.com/emporix/api-references/pull/682)
(merged 2026-12-02) removed what had been deprecated since 2026-05-25 and
2026-06-18 with removal date 2026-12-01:

- `POST /indexing/{tenant}/reindex` and the `Reindex` schema;
- `POST /ai-rag-indexer/{tenant}/{type}/reindex`;
- `name` and `description` on `MetadataFilter` (`filter-metadata` response).

The daily sync failed from 2026-12-03 on: the regenerated `indexing-service`
types no longer export `Reindex`, which `ReindexInput` aliased, so the SDK build
broke and no sync PR could open. The SDK removes `indexing.reindex()`,
`ReindexInput` and `ragIndexer.reindex()` (a major release); the replacement for
both is `indexing.createReindexJob({ entityType, rag? })`. This entry vendors
nothing: the `MetadataFilter` fields drop out of the type with the next sync,
and no SDK code reads them.

## 2026-12-02 — availability, indexing-service: locations removed, provider rules

Vendored by the daily sync in viuteam/emporix-sdk#479 (`availability`,
`indexing-service`). **0 new endpoints, 5 removed, 0 newly deprecated** —
measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): `availability`
11/11 and `indexing-service` 10/10 covered, and the remaining uncovered list is
exactly the documented exclusions.

### Endpoints

- **availability** — the five deprecated location operations are gone:
  `GET`, `POST`, `PUT /availability/{tenant}/locations/{site}`,
  `DELETE /availability/{tenant}/locations/{location}` and
  `POST /availability/{tenant}/search/locations`, together with their schemas
  (`Location`, `LocationList`, `LocationOrder*`, `LocationSearch`,
  `GenericLocation`, `ProductLocation*`, `SuccessResponse`). Announced in the
  [Emporix changelog](https://developer.emporix.io/changelog) on 2026-12-01: the
  functionality was sunset, there is no replacement. The SDK never wrapped them,
  so no facade changes. `client.locations` is the unrelated
  `/customer-management/{tenant}/locations` service and is not affected.

### Fields

- **indexing-service** — `active` moved from `IndexPublicConfiguration` to
  `IndexConfiguration`. `IndexPublicConfig` (returned by
  `listPublicConfigurations` / `getPublicConfiguration`) no longer has it; code
  reading `publicConfig.active` stops compiling. `IndexConfig` still has it.
- **indexing-service** — `excludedMixinKeys`, `includedMixinPaths` and
  `siteAwareMixinsStrategy` descriptions rewritten; no type change. The examples
  now use `productInfo.**`-style patterns.

### Behaviour

- **Indexing: one active provider per tenant.** `POST` and
  `PUT /indexing/{tenant}/configurations…` return a new `409` when another
  provider is already active.
- **Indexing: unknown provider is `400`, not `404`**, on `GET` and `DELETE
  …/configurations/{provider}` and `GET …/public/configurations/{provider}`.
  Provider names are case sensitive (`ALGOLIA`, `BATTERY_INCLUDED`), so the
  lowercase `"algolia"` that `docs/indexing.md` used in its examples was
  rejected; the examples are fixed.
- **Indexing: `PUT …/configurations/{provider}` ignores a `provider` in the
  body** — the path decides.
- **Indexing: `POST …/reindex-jobs` returns `400` also when the stored
  configuration cannot be read** (BatteryIncluded, `PRODUCT`).
- `POST /indexing/{tenant}/reindex` passed its announced removal date
  (2026-12-01) but is still in the spec as deprecated; `indexing.reindex()`
  stays until the path is removed.
- Not from this sync's spec diff, announced 2026-11-26: BatteryIncluded documents
  of `DYNAMIC_VARIANT` products carry `_product.variantGroupId`. That is the
  indexed document, not an Indexing Service API field — nothing in the SDK
  changes.

## 2026-11-24 — audit-logs-changelog, import-service: cursor paging, 7-day window, XML files

Vendored by the daily sync in viuteam/emporix-sdk#476 (`audit-logs-changelog`,
`import-service`). **0 new endpoints, 0 removed, 0 newly deprecated** —
measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): both specs stay
fully covered (1/1 and 30/30), and the remaining uncovered list is exactly the
documented exclusions.

Both changes were announced in the
[Emporix changelog](https://developer.emporix.io/changelog) on 2026-11-24; the
audit-log one is flagged there as a major change.

### Endpoints

No new paths. One new mode on an existing path:

- **audit-logs-changelog** — `GET /changelog/{tenant}/changelogs` gained cursor
  pagination: the query parameters `pagination` (`offset` | `cursor`), `next`
  and `prev`, the `x-next-cursor` / `x-prev-cursor` response headers, and a
  `ChangelogCursorPageResponse` body without totals. The facade never sent the
  new parameters. SDK: added `auditLogs.listByCursor`, returning the new
  `AuditLogCursorPage` (`items`, `hasNextPage`, `nextCursor`, `prevCursor`);
  `auditLogs.list` stays offset-only. See
  [audit-logs.md](./audit-logs.md#cursor-mode--listbycursor). Not verified
  against a live tenant, no React or Angular hook (the service is
  service-account only).

### Fields

- **import-service** — `sourceDataset.recordsPath` and
  `sourceDataset.repeatingElements` for XML file sources, documented in the
  `SourceDataset` prose (the generated type is open, so no type diff). Reachable
  without a facade change.

### Behaviour

- **Audit log default window: 30 → 7 days.** Without an `occurredAt` lower
  bound outside an `OR` condition, both modes now return only the last 7 days.
  An unfiltered `auditLogs.list()` silently covers less than before. JSDoc and
  [audit-logs.md](./audit-logs.md#the-two-things-that-will-bite-you) updated.
- Audit log cursor mode: a cursor is bound to tenant, `q` and `size` (`400`
  otherwise); `next` + `prev` together, `page` in cursor mode, and a cursor with
  `pagination=offset` are each `400`. The time window is fixed by the first
  page.
- **Import: file streams read XML** as well as CSV, in the format of the
  stream's connection, optionally `.gz` / `.zip`. A malformed XML file or a
  `recordsPath` that matches nothing while another element repeats fails the
  stream with `CONFIGURATION`; a record over `maxColumns` fails alone with
  `REJECTED_BY_SOURCE`. See [import.md](./import.md#xml-files).

## 2026-11-23 — category, media, availability, product: bulk writes

Vendored by the daily sync in viuteam/emporix-sdk#472 (`availability`,
`category`, `media`, `product`). **9 new endpoints, 0 removed, 0 newly
deprecated** — measured by mapping operations on path literal
(`node .claude/skills/emporix-api-sync/scripts/coverage.mjs`): the four specs
went from 9 uncovered to 0, and the remaining uncovered list is exactly the
documented exclusions.

### Endpoints

All announced in the [Emporix changelog](https://developer.emporix.io/changelog)
on 2026-11-23. None of the new methods is verified against a live tenant yet,
and none has a React or Angular hook.

- **category** — `POST` and `PATCH /category/{tenant}/categories/bulk`,
  `DELETE …/categories/{categoryId}/assignments/references/bulk`. SDK: added
  `categories.bulkCreate`, `categories.bulkPatch` and
  `categories.assignments.bulkRemoveByReference`. See
  [categories.md](./categories.md#bulk-writes).
- **media** — `POST`, `PATCH` and `DELETE /media/{tenant}/assets/bulk`. SDK:
  added `media.bulkCreate` (JSON for LINK, multipart for BLOB), `media.bulkPatch`
  and `media.bulkRemove`. See [media.md](./media.md#bulk-create-patch-and-delete).
- **availability** — `PATCH /availability/{tenant}/availability/{productId}/{site}`
  and `PATCH …/availability/bulk`. SDK: added `availability.patch` and
  `availability.bulkPatch`. See [availability.md](./availability.md#admin-writes).
- **product** — `PATCH /product/{tenant}/products/bulk`. SDK: added
  `products.bulkPatch`. See [products.md](./products.md#bulk-partial-update).

### Fields

No new fields on existing schemas. The new request and result schemas are
aliased: `CategoryBulkCreateInput`, `CategoryBulkPatchInput`,
`CategoryBulkResult`, `CategoryAssignmentRefBulkDeleteInput`,
`AssetBulkCreateInput`, `AssetBulkPatchItem`, `AssetBulkRemoveInput`,
`AssetBulkResult`, `AssetBulkOptions`, `AvailabilityPatchOperation`,
`AvailabilityBulkPatchInput`, `ProductBulkPatchInput`. The media spec adds an
optional `vendor-id` header on the bulk path, without describing its effect.

### Behaviour

- Every bulk call answers `207` with one result per entry and caps at 200
  entries; more is a whole-call `400`. An empty array answers `207` with `[]`.
- None of the partial updates creates a missing record (`404`), unlike the
  `PUT` upserts next to them.
- Availability JSON-Patch uses upper-case `op` (`REPLACE`, `REMOVE`); media uses
  lower-case RFC-6902 ops.
- Category `bulkPatch` requires `metadata.version` per entry (optimistic
  locking), and the `publish` query flag must agree with `published` on the
  entries.
- Media bulk delete is idempotent: an asset that is already gone still answers
  `204` for its item (Emporix media guide).
- `docs/media.md` used to say Media has no batch endpoint, and the JSDoc on
  `availability.update` said there is no `PATCH`; both are corrected.

## 2026-11-21 — webhook: failed messages, jobs, delivery status; AI artifacts and provenance; indexing, import, price, cart

Vendored by the daily sync in viuteam/emporix-sdk#455, #457, #459 and #461
(`price`, `import-service`, `ai-service`, `cart`, `indexing-service`, `order-v2`,
`product`, `webhook`). **8 new endpoints, 0 removed, 0 newly deprecated** —
measured by mapping operations on path literal (`coverage.mjs`), and by
diffing the specs' path keys and methods between the two syncs.

### Endpoints

- **webhook** — failed messages and jobs
  ([emporix/api-references#657](https://github.com/emporix/api-references/pull/657),
  [#659](https://github.com/emporix/api-references/pull/659)). SDK: added
  `listFailedMessages`, `getFailedMessage`, `deleteFailedMessage`,
  `resendFailedMessage`, `restartFailedMessages`, `deleteFailedMessages`,
  `listJobs` and `getJob` on `client.webhooks`. The facade now covers all 18
  operations. See [webhook.md](./webhook.md#failed-messages).

### Fields

Nothing to build: the facade types alias the generated ones, so these arrived
with the sync. They did need documenting:

| Where | Field | Note |
|---|---|---|
| webhook `GET /config`, `GET /config/{code}` | `expand=deliveryStatus` → `deliveryStatus` on the config and each entry; `suspendedAt` on an entry | a query parameter the facade did not send; `listConfigs` / `getConfig` now take `{ expand }` |
| ai-service chat and generation responses | `artifacts` (`ChatArtifact`), stream events for ready and failed artifacts, provenance in `mixins` / `metadata` | [#629](https://github.com/emporix/api-references/pull/629), [#646](https://github.com/emporix/api-references/pull/646), [#648](https://github.com/emporix/api-references/pull/648), [#651](https://github.com/emporix/api-references/pull/651) |
| ai-service agent and template responses | built-in file generator (`type: file`, `FileNativeToolConfig`) | not a creatable tool: enable it with the reserved id `file_generator` in the agent's `nativeTools`; [#629](https://github.com/emporix/api-references/pull/629) |
| ai-service agents and custom / dynamic MCP servers | `metadata.mixins` + `mixins` | [#656](https://github.com/emporix/api-references/pull/656) |
| indexing-service config | `enrichments` (`AVAILABILITY`, `PRICE`), `siteAwareMixinsStrategy` (`FAN_OUT`, `INHERITANCE`) | BatteryIncluded only, see below; [#644](https://github.com/emporix/api-references/pull/644), [#649](https://github.com/emporix/api-references/pull/649) |
| import-service product streams | `variantRole`, `variantModel`, `templateId` | parents and variants, up to four levels with `DYNAMIC`; [#643](https://github.com/emporix/api-references/pull/643) |

### Behaviour

- **webhook**: a target is switched off after 100 failed deliveries in a row
  (`webhookFailureThreshold`, 10–1000) and its events are stored for 14 days on
  production, 1 day on preprod. Resending needs the target active again (409
  otherwise), and only one restart job runs per tenant (409).
- **ai-service**: chat attachment uploads accept jpg/jpeg, png, pdf, csv,
  text/txt, json, xml, html/htm and xlsx, and the file extension must match the
  part's content type ([#660](https://github.com/emporix/api-references/pull/660)).
- **indexing-service**: `enrichments` or `siteAwareMixinsStrategy` sent for a
  provider other than BatteryIncluded answer `400`, even as an empty list; so
  does an unknown value.
- **price**: matching now documents its price-list ranking — customer, then
  country, then region match; only the highest rank with a price for the item
  is used, and price lists beat catalog prices
  ([#641](https://github.com/emporix/api-references/pull/641)).
- **cart, product, order-v2**: `allOf` wrappers whose `type: object` member made
  a string type unsatisfiable were removed
  ([#645](https://github.com/emporix/api-references/pull/645), reported as
  [#642](https://github.com/emporix/api-references/issues/642)). An external cart
  item (`itemType: "EXTERNAL"`, no `priceId`) now type-checks.

Not vendored yet: bulk media, availability and category writes
([#653](https://github.com/emporix/api-references/pull/653)–[#655](https://github.com/emporix/api-references/pull/655)).
They were merged into a feature branch, not `main`, and arrive with the sync
that follows their merge.

## 2026-11-09 — returns: sites; schema and product: localized OBJECT mixins; language codes

Three entries of the [changelog](https://developer.emporix.io/changelog). The specs
of the first two arrived with the daily sync (viuteam/emporix-sdk#447, `product`,
`returns`, `schema`): measured by path literal, **0 new endpoints, 0 removed** —
returns 6 of 6 and the rest unchanged.

- **Returns: sites on returns**
  ([emporix/api-references#612](https://github.com/emporix/api-references/pull/612)).
  `siteCode` and `restriction` are copied from the orders on create and returned
  on read; update and patch bodies do not take them. `q=siteCode:DE` filters.
  Site-suffixed employee scopes (`returns.returns_manage--DE`) see only matching
  returns: `404` outside, `403` on creating one. Existing returns get no site.
  Documented in [returns.md](./returns.md#sites); the types arrive through the
  aliases.
- **Schema and product: localized `OBJECT` mixins**
  ([emporix/api-references#620](https://github.com/emporix/api-references/pull/620)).
  With `languageSchemaVersion` v2 an `OBJECT` attribute can be localized, and an
  `ARRAY`'s `arrayType` carries `localized`, `nullable` and nested `attributes`.
  `Accept-Language` filters these maps on product and custom-instance reads.
  The `@viu/emporix-mixins` attribute fallback now reads that shape — and, fixed
  on the way, `metadata.required` and `{ value }` enum values, which it read
  from the wrong place before.
- **Custom language codes** (`en-NL`), compared without regard to case
  ([emporix/api-references#622](https://github.com/emporix/api-references/pull/622),
  merged after the sync ran — the product, brand and site-settings specs follow
  with the next one). The React and Angular site state now matches a language
  against the site's `languages` the same way and adopts the site's spelling.

Not vendored yet: the indexing service's per-tenant Battery Included `apiUrl`
([emporix/api-references#638](https://github.com/emporix/api-references/pull/638)),
merged after the sync ran as well.

## 2026-11-06 — import-service: queue a failed file again, run responses

[Changelog](https://developer.emporix.io/changelog) "Import Service: queue a
failed file again" and "run responses and the last imported file", from
[emporix/api-references#626](https://github.com/emporix/api-references/pull/626)
and [#632](https://github.com/emporix/api-references/pull/632). Vendored by the
daily sync; measured by path literal: 29 → 30 live operations, **1 new
endpoint**, now wrapped (30 of 30).

| Operation | Method |
|---|---|
| `POST /streams/{streamId}/files/{fileId}/requeue` | `requeueStreamFile` — not retried on a 5xx |

- The file queue reports `lastProcessed`, the newest imported file, whatever
  `historyLimit` is.
- `triggerRun` and `retryRun` answer `404` for an unknown configuration or run
  (it was `500`); a real run with nothing to import answers `400`.
- A run that finds no file waiting says so in the stream's `message`.

Documented in the facade JSDoc and [import.md](./import.md#file-based-streams).

## 2026-10-29 — search-service: customer and legal-entity search, analyzers and lists

[Changelog](https://developer.emporix.io/changelog), vendored by the daily sync
(viuteam/emporix-sdk#436). 15 of 15 operations covered, no new endpoints.

- `type` can now be `customer` or `legal-entity` besides a custom schema type.
  Searching needs `customer.customer_read` / `…_read_own` or
  `customermanagement.legalentity_read` / `…_read_own`; a site-restricted scope
  returns only documents whose `restriction` / `restrictions` match.
- An index can define `analyzers` and index a list of objects through
  `itemFields`; a `TEXT` or `PHRASE` query can pick an `analyzer`. New alias
  `SearchIndexAnalyzer`.

Documented in the `SearchService` JSDoc and [search.md](./search.md#types-and-scopes).

The other entries of 2026-10-29 to 2026-11-05 — the AI `search` tool, the RAG
indexer's customer and legal-entity types, reindexing customers and legal
entities, `restriction` on the customer webhooks, the IAM removals and the
undeletable IAM system groups — arrived as spec changes through the daily sync
with no endpoint for this SDK to add, and are not described here yet.

## 2026-10-28 — import-service: file imports and run counter reconciliation

[Changelog entry](https://developer.emporix.io/changelog) "Import Service: file
imports and run counter reconciliation", from
[emporix/api-references#604](https://github.com/emporix/api-references/pull/604).
`fetch:specs` reported `changed since last vendored: import-service` and nothing
else. Measured by path literal (`coverage.mjs --spec import-service`): 24 live
operations before, 29 after. **5 new endpoints, 0 removed, 0 deprecated.** All
five are wrapped, so the facade covers 29 of 29.

### Endpoints

| Operation | Method |
|---|---|
| `GET /streams/{streamId}/files` (`historyLimit`) | `listStreamFiles` |
| `POST /streams/{streamId}/files` (multipart, part `file`) | `uploadStreamFile` |
| `GET /streams/{streamId}/files/limits` | `getStreamFileLimits` |
| `PUT /streams/{streamId}/files/order` | `setStreamFileOrder` |
| `DELETE /streams/{streamId}/files/{fileId}` | `deleteStreamFile` |

New public types: `ImportFile`, `ImportFileStatus`, `ImportFileQueue`,
`ImportFileUploadLimits`.

### Fields

Nothing to build — they arrive through the existing aliases:

| Where | Field | Note |
|---|---|---|
| run, run stream | `collapsed`, `embedded` | the counters now reconcile: `recordsRead` = created + updated + skipped + unresolvedParents + deleted + failed + collapsed + embedded |
| run stream | `filesRead`, `fileNames` | the files a file-based stream read; a retry re-reads exactly these |
| run stream | `capSkipped`, `keylessSeen`, `sweep` | licence cap reached, a record without a key, the unresolved-parent repair pass |
| stream | `sourceDataset`, `fileMode` | how the stream addresses its source; `SNAPSHOT` (default) or `INCREMENTAL` per file |
| stream | `connectionId`, `parentKeyField`, `hashIncludesDeltaField`, `schemaAttributes`, `mappingSchemaVersions`, `abortOnSchemaVersionDrift`, `dependsOn`, `nameField` (deprecated) | now in the spec |
| error record | `errorCode` | values documented, still a free string: new `CONFIGURATION`, `EXTERNAL_SYSTEM`, `REJECTED_BY_SOURCE` |

### Behaviour

- The service dedupes uploads on the SHA-256 of the content: the same bytes
  answer `409` once imported or queued, while a `FAILED` file is accepted again.
  `uploadStreamFile` is therefore not retried on a 5xx.
- Reordering takes every waiting file's id and is refused while a run is in
  flight; only a waiting file can be removed.

Updated: the `ImportRun`, `ImportRunStream`, `ImportStream` and
`ImportErrorRecord` JSDoc, and [import.md](./import.md#file-based-streams).
Not verified against a live tenant.

## 2026-10-16 — search-service: CONTAINS filter, Search Cockpit release

[Release note](https://developer.emporix.io/release-notes) "Search for Custom
Instances" — the Search Service plus the new Search Cockpit in the Management
Dashboard, both preview. The spec change came with
[emporix/api-references#576](https://github.com/emporix/api-references/pull/576),
merged ten minutes after the daily sync ran, so it was vendored by hand.
`fetch:specs` reported `changed since last vendored: search-service` and nothing
else. Measured by path literal (`coverage.mjs --spec search-service`): 15 live
operations before and after. **0 new endpoints, 0 removed, 0 deprecated, no new
parameters.** The facade covers all 15.

### Fields

| Where | Field | Note |
|---|---|---|
| filter node | `operator: "CONTAINS"` | case- and diacritic-insensitive substring match; non-blank value; the field needs `text: true` in the index; the service adds the `*` wildcards and escapes `\`, `*`, `?` |

Nothing to build — `SearchFilterNode` aliases the generated `FilterNode`.

### Behaviour

- Every upstream example now writes the custom schema type in upper case
  (`VEHICLE`, `BIKE`) — the type as the Schema Service stores it. The examples in
  [search.md](./search.md) and the `search()` JSDoc follow. Whether the service
  matches the type case-insensitively is not verified.

## 2026-10-14 — import-service: queued import runs

[Changelog entry](https://developer.emporix.io/changelog) "Import Service - queued
import runs" (a major change upstream), from
[emporix/api-references#574](https://github.com/emporix/api-references/pull/574).
`fetch:specs` reported `changed since last vendored: import-service` and nothing
else. Measured by path literal (`coverage.mjs --spec import-service`): 24 live
operations before and after. **0 new endpoints, 0 removed, 0 deprecated, no new
parameters.** The facade covers all 24; the change is behaviour and fields.

### Fields

Nothing to build — they arrive through the `ImportRun` alias:

| Where | Field | Note |
|---|---|---|
| run | `status` | new `RESUMABLE` (interrupted, resumes by itself, not final); `QUEUED` is now what trigger and retry return |
| run | `executionStartedAt` | when it began executing; `null` while queued. `startedAt` now means *requested* |
| run | `queueWaitingFor`, `queuePosition` | queued runs only: `WORKER` / `PREVIOUS_RUN` / `TENANT_LIMIT`, approximate position |
| run | `supersededRequests`, `lastRequestedAt` | scheduled requests folded into a queued run |
| run | `mappingVersions` | fixed when execution starts, absent while `QUEUED` — so absent on the trigger response |

### Behaviour

- `triggerRun` and `retryRun` return the run `QUEUED`; `409` while the
  configuration has a run `QUEUED`, `RUNNING` or `RESUMABLE`. The `429` for
  `maxConcurrentImports` is gone: excess runs wait (`TENANT_LIMIT`).
- Scheduled runs are no longer skipped when the configuration is busy; they queue,
  or fold into an already queued full run.
- `cancelRun`: a queued run is cancelled at once; a `RESUMABLE` run needs
  `force: true`, else `409`.
- `stats`: `activeRuns` counts `QUEUED`, `RUNNING` and `RESUMABLE`;
  `avgRunDurationSec` excludes queue time.

Updated: the `triggerRun`, `retryRun`, `cancelRun` and `getLicense` JSDoc, the
`ImportRun` JSDoc and [import.md](./import.md#runs-queue-first). Nothing in the
repo compared a run's status with `RUNNING`.

## 2026-10-09 — search-service: index export and import

[Changelog entry](https://developer.emporix.io/changelog) "Search Service - index
configuration export and import", from
[emporix/api-references#565](https://github.com/emporix/api-references/pull/565).
`fetch:specs` reported `changed since last vendored: search-service` and nothing
else. Measured by path literal (`coverage.mjs --spec search-service`): 13 →
**15** live operations. **2 new endpoints, 0 removed, 0 deprecated.** The facade
covers all 15.

### Endpoints

- **search-service** — `POST /search/{tenant}/search/indexes/export`
  (`search.search_manage`) → `client.search.exportIndexes`: one package of the
  selected indexes' configuration, `{ exportedAt, data }`, with `data` a
  base64-encoded JSON array (no `status`, no `metadata`).
  `POST /search/{tenant}/search/indexes/import` (`search.search_manage`) →
  `client.search.importIndexes`: creates or updates each index in the package and
  answers one `{ id, type, jobId?, jobType? }` per index. See
  [search.md](./search.md#copying-indexes-to-another-tenant).

### Behaviour

- **`PUT …/{type}/indexes/{id}` no longer needs `metadata.version` on an
  update.** Sent, it is an optimistic lock (`409` when stale); the `400`
  «metadata.version is required to update an index» is gone. Saved searches
  still require it.
- Import is not atomic: indexes before a failing one stay written, and the
  response is only the failing index's error.

## 2026-10-08 — search-service: new service (preview)

[Changelog entry](https://developer.emporix.io/changelog) "Search Service - search,
indexes, and saved searches"; the spec reached `emporix/api-references` `main`
with [emporix/api-references#556](https://github.com/emporix/api-references/pull/556)
on 2026-10-08. A new spec, so the daily sync could not pick it up: `search-service`
was added to `SPECS` in `scripts/fetch-specs.ts`, and `fetch:specs` reported
`changed since last vendored: search-service` and nothing else. Measured by path
literal (`coverage.mjs --spec search-service`): **13 new endpoints, 0 removed,
0 deprecated.** The new `client.search` (`SearchService`) covers all 13.

### Endpoints

| Operation | Scope | SDK |
|---|---|---|
| `POST /search/{tenant}/search/{type}` | `search.search_read` + read access to the documents | `search` |
| `GET /search/{tenant}/search/queries`, `GET …/search/{type}/queries` | `search.search_read` | `listSavedSearches` (`type` optional) |
| `GET`, `PUT`, `DELETE /search/{tenant}/search/{type}/queries/{id}` | read / `search.search_manage` | `getSavedSearch`, `upsertSavedSearch`, `deleteSavedSearch` |
| `GET /search/{tenant}/search/indexes`, `GET …/search/{type}/indexes` | `search.search_read` | `listIndexes` (`type` optional) |
| `GET`, `PUT`, `DELETE /search/{tenant}/search/{type}/indexes/{id}` | read / `search.search_manage` | `getIndex`, `upsertIndex`, `deleteIndex` |
| `GET /search/{tenant}/jobs`, `GET /search/{tenant}/jobs/{id}` | `search.search_read` | `listJobs`, `getJob` |

The two tenant-wide lists (`/search/queries`, `/search/indexes`) are the "2 new
endpoints" of the last upstream commit; each item carries `type`. See
[search.md](./search.md).

### Behaviour

- Preview, custom schema types only.
- `PUT` is an upsert with two success shapes: a saved search answers `201 { id }`
  or `204`, an index `202 { id }` (a build job) or `204` (ready and unchanged).
  An update needs `metadata.version` (`400` without, `409` when stale).
- Filter and sort fields must be indexed (`exact`), or the search answers `400`.
- Paging, `sort` and `fields` of the `POST` search are query parameters; the
  facade sends them there.

## 2026-10-02 — release notes: Import Tool, cloud function hosting (no API change)

Two [product releases](https://developer.emporix.io/release-notes) with no API
change behind them, checked so the next sync does not have to:

- **Import Tool** — the Management Dashboard interface over the Import Service.
  Upstream `import-service` `api.yml` is byte-identical to the vendored copy; the
  API change that prepared it shipped on 2026-09-28 (below).
- **Cloud function hosting** — dashboard lifecycle features: descriptions and
  tags, a sandbox test, build history, and deleting a function now removes its
  deployments. The invocation endpoint that `client.cloudFunctions.invoke` wraps,
  `/cloud-functions/{tenant}/functions/{functionId}[/sub-path]`, is unchanged,
  and `emporix/api-references` has no spec for hosting management.

## 2026-09-30 — cart: command chain endpoint

Vendored by the bot's [#359](https://github.com/viuteam/emporix-sdk/pull/359);
the facade followed separately. Measured by path literal
(`coverage.mjs --spec cart`): 24 → **25** live operations. **1 new endpoint,
0 removed, 0 newly deprecated.** The facade covers all 25.

### Endpoints

- **cart** — `POST /cart/{tenant}/carts/{cartId}/execute` (customer token, or
  `cart.cart_manage`; `cart.cart_manage_external_prices` for external prices,
  products, fees or discounts) → `client.carts.execute`: runs up to ten existing
  cart operations on one cart in one request and answers `207` with one result
  per command. React: `useCartCommands`; Angular:
  `injectCartMutations().execute`. See [cart.md](./cart.md).

### Fields

Nothing else changed in `cart.yml`: the sync added one tag, the path and five
schemas (`executeRequest`, `executeCommand`, `executeCommandOptions`,
`executeResponse`, `executeCommandResult`).

### Behaviour

- `207` covers all-2xx chains **and** partial failures. With the default
  `onError=fail` the chain stops after the first non-2xx command, whose REST
  error body is its `data`; the SDK throws that error, and the commands before
  it are already applied.
- A whole-request `400` (no commands or more than ten, unknown type, bad
  `onError` / `versioning`, missing `resourceVersion` under
  `versioning=explicit`) means no command ran.
- The request takes about as long as its commands together; Emporix asks
  clients and gateways to size timeouts for the whole chain.

## 2026-09-28 — media: direct storage uploads and downloads

Vendored by the bot's [#347](https://github.com/viuteam/emporix-sdk/pull/347)
(types only, released in 4.0.1); the facade followed separately. Measured by
path literal (`coverage.mjs --spec media`): 7 → **9** live operations. **2 new
endpoints, 0 removed, 0 newly deprecated.** The facade covers all nine.

### Endpoints

- **media** — `POST /media/{tenant}/assets/upload-session`
  (`media.asset_manage` or `…_manage_by_vendor`) → `client.media.startUploadSession`:
  creates a `PENDING` BLOB asset and returns the storage request to send the file
  with — a signed Google Cloud Storage `PUT` or `POST` policy, or a Cloudinary
  form. `GET /media/{tenant}/assets/{assetId}/download-url` (`media.asset_read`,
  `…_read_by_vendor` or `…_manage_by_vendor`) → `client.media.getDownloadUrl`:
  a signed GCS URL for a private blob (15 minutes), the permanent Cloudinary URL
  for a public one, the stored URL for a link.

### Fields

| Where | Field | Note |
|---|---|---|
| asset | `status` (`PENDING` / `READY`) | only on BLOBs created through an upload session; absent means ready |
| OAuth scopes | `media.asset_read_by_vendor`, `media.asset_manage_by_vendor` | now declared in the spec |

### Behaviour

- **Direct upload is opt-in per tenant**, through Emporix Support. Without it the
  upload session answers `403` «direct upload is not enabled for this tenant» and
  creates nothing. The download URL does not depend on that setting.
- **The classic create and update accept 30 MB** instead of 10 MB.
- **The classic download** now documents `409` (asset still `PENDING`, file not
  in storage) and `413` (known size above the streaming limit, 30 MB by default),
  and Emporix recommends the download URL for every download. The `413` example
  message still says «10 megabytes».
- A `PENDING` asset whose file has arrived is completed by the download URL call
  or by retrieving the asset; `media.asset-created` fires only then.

## 2026-09-28 — import-service: published mappings for import runs

Vendored by the bot's [#345](https://github.com/viuteam/emporix-sdk/pull/345)
(types only) and documented on 2026-10-02. Measured by path literal
(`coverage.mjs --spec import-service`): 24 → **24** live operations. **0 new
endpoints, 0 removed, 0 newly deprecated.** The facade covers all 24.

### Fields

Nothing to build — they arrived through the type aliases. They did need
documenting:

| Where | Field | Note |
|---|---|---|
| `triggerRun` body | `mappings` (`published` / `draft`) | dry-run only, default `published`; no effect on a real run |
| run | `mappingVersions[]` | `{ streamId, version }`, fixed when the run starts; `0` = no published mappings; absent on a draft dry run and on older runs |
| run | `dryRunPublished` | which mappings a dry run used |
| run and stream status | `ABORTED` | refused because of the configuration; nothing read or written |

### Behaviour

- A run executes each stream's **published** mappings. Publishing needs
  `importtool.import_manage` and is not in the public API reference, so the SDK
  cannot do it; it happens in the Import Tool.
- A stream whose mappings were never published is not run: it is `ABORTED` in
  the run details, and the run finishes `PARTIAL`.
- **A refused run still answers `200`.** When `streamIds` names such a stream,
  or every enabled stream is one, `triggerRun` resolves with the run, which then
  finishes `ABORTED` with a `message` naming the streams. `retryRun` can end
  `ABORTED` the same way.
- A dry run with a `mappings` value other than `published` or `draft` answers
  `400`, with a Spring-style body (`timestamp`, `status`, `error`, `path`)
  instead of the usual error message. The SDK's type admits only the two values.

## 2026-09-14 … 2026-09-25 — segment IAM groups, import run diagnostics, AI attachment reuse

Vendored by a manual sync once the pick-pack removal (below) unblocked
`fetch-specs`; it supersedes the bot's sync PR, frozen at the 2026-09-16 state.
Five specs drifted. Measured by path literal:

| Spec | Live operations | New | Removed |
|---|---|---|---|
| customer-segment | 30 → **36** | 6 | 0 |
| import-service | 21 → **24** | 3 | 0 |
| ai-service | 57 → 57 | 0 | 0 |
| audit-logs-changelog | 1 → 1 | 0 | 0 |
| shipping | 44 → 44 | 0 | 0 |

**9 new endpoints, 0 removed, 0 newly deprecated.** The facade covers all of
them; every one of the five specs is at full coverage.

### Endpoints

- **customer-segment** (2026-09-16) — IAM group assignments: `GET`, `POST
  …/search`, and `GET`/`PUT`/`DELETE …/{groupId}` under
  `/segments/{segmentId}/groups` (`segment_read` / `segment_manage`). SDK:
  `client.segments.groups.{list,search,get,assign,remove}`. Only groups with
  `userType: CUSTOMER` can be assigned; the upsert answers `201`/`204` without a
  body. Plus `GET /segments/me` (`segment_read_own`): the customer's active
  segments, direct and inherited through groups — SDK: `client.segments.listMine`.
- **import-service** (2026-09-14, 2026-09-23) — `GET /configs/{configId}/stream-order`
  → `client.imports.getStreamOrder`; `GET /runs/{runId}/diagnostics` and
  `…/diagnostics/csv` → `client.imports.listRunDiagnostics` /
  `downloadRunDiagnosticsCsv`. Diagnostics are a capped sample: `limit`
  defaults to 500 for JSON and 50 000 for CSV.

### Fields

Nothing to build — they arrived through the type aliases. They did need
documenting:

| Where | Change | Note |
|---|---|---|
| `triggerRun` body | `streamIds` added | ids, not names — `getStreamOrder` reports names |
| import stream | `deleteConfig` documented | how source deletes propagate |
| import stream | `targetDeleteSubscriptionEnabled`, `onTargetReappear` **removed** | upstream no longer reacts to targets deleted outside the import; a type-level removal, allowed because the service is preview |
| AI request/session logs | `promptTokens`, `completionTokens` | per request, rolled up per session |
| AI agent responses | `handOff` deprecated | no longer used |
| audit-logs `q` | `entity:quote`, `entity:site` | quote and site history |

### Behaviour

- **AI attachment reuse** (2026-09-25) now answers `200` with `{ id, sessionId }`
  instead of `204`, accepts a JSON body besides the form field, and no longer
  requires the `session-id` header — without it the service opens a session and
  returns its id. `reuseAttachment` follows: it resolves to the attachment, and
  `sessionId` is optional. It keeps sending the form field.
- **AI cursor pagination** (2026-09-17) on agent request/session logs and jobs:
  `next`/`prev` plus `X-Next-Cursor`/`X-Prev-Cursor`. **Not exposed** — those
  facades return plain arrays, so the headers are dropped. Offset paging still
  works.
- **Webhook events** (2026-09-14, 2026-09-23): `client-management.location-*`
  and `customer.sign-up`. Not part of any vendored spec; nothing to change.

## 2026-09-16 — pick-pack: End of Life, service removed

Upstream [api-references#497](https://github.com/emporix/api-references/pull/497)
merged 13:10 UTC and deleted `orders/pick-pack` outright — the API reference and
all twelve `/pick-pack/{tenant}/…` endpoints, deprecated since 2026-05-25. The
SDK facade is removed in the same way SEPA Export was in 3.0.0; see the
`@viu/emporix-sdk` 4.0.0 changelog. **0 new endpoints, 12 removed** — the whole
spec.

The daily sync had run successfully at 11:20 UTC that day. From 2026-09-17 on it
failed on every run: `fetch-specs` throws on the 404 for the deleted spec, which
also stopped the vendoring of every other service behind it, so upstream changes
after 2026-09-16 are not on `main` yet and the open sync PR still holds the
2026-09-16 state.

The same Emporix changelog day removed the Supplier Service. Nothing to do here:
the SDK never vendored or wrapped it.

## 2026-09-10 — media: JSON Patch for assets; ai-service: reusable chat attachments

Vendored by a manual sync run; the facade follows in the same PR. Three specs
drifted — `media`, `ai-service` and `product` — and only one of them added an
operation. Measured by path literal: media 6 → **7**, ai-service 57 → 57,
product 17 → 17.

### Endpoints

- **media** — new `PATCH /media/{tenant}/assets/{assetId}`, an RFC-6902
  op-array (`add`/`remove`/`replace`), `204`, scopes `media.asset_manage` /
  `media.asset_manage_by_vendor`. SDK: added `client.media.patch`. **1 new
  endpoint, 0 removed, 0 newly deprecated.** It is the only way to change a
  `BLOB` asset's metadata without re-uploading the file, since
  `update(…, { kind: "blob" })` always replaces the bytes.
- **ai-service** — `POST /ai-service/{tenant}/agentic/{agentId}/attachments`
  changed shape rather than multiplying: the multipart body is now a `oneOf` of
  `attachment` (a file, `201` with the new id) or `attachmentId` (reuse,
  **`204`**). Exactly one, or `400`. SDK: added `client.ai.reuseAttachment` as a
  separate method — the response types differ (`Attachment` vs nothing) and the
  `session-id` header is required for the reuse but optional for the upload, so
  one overloaded call could not express either rule.

### Fields

| Where | Field | Note |
|---|---|---|
| media `RefId.type` | `AGENT` | new reference type; links a `PRIVATE` asset to an AI agent |

Nothing to build for that one — the facade aliases the generated types, so
`AssetRefId` accepted it with the sync.

### Prose only, but worth reading

**product** drifted with **no** schema and **no** operation change, and the
upstream changelog says nothing about it at all. What it added is the mixin
merge contract, which was previously undocumented and is easy to get backwards:

- `PATCH` (`products.update`) **merges** mixins. An omitted mixin name stays,
  sent fields merge recursively, and `null` stores `null` rather than deleting.
- So there is no way to delete a mixin through `PATCH`. That needs
  `PUT ?partial=false` (`products.replace`) with a complete document that omits
  the mixin from both `mixins` and `metadata.mixins`.
- Despite the verb, `PATCH` is **not** a JSON-Patch endpoint — an op-array of
  `{ op, path, value }` is rejected. (Media's new `PATCH`, confusingly, is.)

Both traps are now in the JSDoc of `products.update` and `products.replace`.

## 2026-09-06 — indexing-service: BATTERY_INCLUDED validates credentials before writing

Vendored by the scheduled sync (#327). **0 new endpoints, 0 removed, 0 newly
deprecated** — 11 operations before and after, and the vendored spec is
byte-identical to upstream. Verified by mapping operations on path literal, not
by count: the sync commit adds and removes zero `operationId` or path lines.
The facade already covers all 11, so nothing had to be built.

### Behaviour

On the `BATTERY_INCLUDED` provider, writes now validate the stored `indexName`
and `writeKey` against the search backend *before* taking effect:

| Case | Status | Effect |
|---|---|---|
| credentials invalid | `400` | nothing written, no job created |
| validation unreachable | **`502`** (new) | nothing written, no job created |

It applies to `POST`/`PUT /configurations`, `POST /reindex`, and
`POST /reindex-jobs` when `entityType` is `PRODUCT`. The generated types picked
up `502: ErrorMessage` on those four operations. The consequence for callers is
that **a `400` here may be about the write key rather than the request body**,
and the two are indistinguishable from the request alone — documented in the
`IndexingService` JSDoc and in [`docs/indexing.md`](./indexing.md).

### Fixed alongside

`listReindexJobs` never forwarded `sort`, which the spec has declared since the
2026-06-18 baseline and 11 other services expose. Pre-existing drift, unrelated
to this sync, fixed while the file was open.

## 2026-09-02 — schema-service: VENDOR_LOCATION

One enum value (#325), on the `type` filter of the schema reads and on
`SchemaType` itself. Nothing to build: `SchemaTypeName` is an alias of the
generated union, so the value became usable with the sync — the case the alias
pattern exists for.

## 2026-09-01 — import-service: removing a schedule, run origin, dry-run sample

Upstream [api-references#509](https://github.com/emporix/api-references/pull/509),
landed 12:48 UTC — 76 minutes after that morning's scheduled sync had correctly
reported import-service unchanged. Vendored by a manual sync run (#319); the
facade follows here.

### Endpoints

- **import-service** — new `DELETE …/configs/{configId}/schedule`
  (`deleteSchedule`, `importtool.import_trigger`). SDK: added
  `client.imports.deleteSchedule`. **1 new endpoint, 0 removed, 0 newly
  deprecated.** The facade now covers all 21 operations.

### Fields

Nothing to build — the facade types alias the generated ones, so these arrived
with the sync. They did need documenting:

| Where | Field | Note |
|---|---|---|
| `triggerRun` body | `sampleSize` | dry-run only, 1–100, default 25 |
| `triggerRun` body | `origin` | free text ≤40 chars; **rejected, not truncated** |
| run response | `dryRunSample[]` | the records a dry run would have written |
| run response | `origin` | echo; absent on older runs |

`setSchedule` also gained a documented `400` (cron/timezone unusable) and `404`
(no such configuration). The `400` names the six-field trap — the five-field
`0 * * * *` was previously stored and then silently never fired. The SDK already
documented six fields, so no behaviour changed.

One thing the spec does not answer: `sourceIssues` was added to the `stats`
response, but the `sections` parameter still documents only
`TOTALS,STREAMS,ERRORS,CHANGES`. Whether a section gates it is unstated, so the
docs tell callers to read it defensively.

## 2026-09-01 — registered the Audit Logs (Changelog) Service

A service that was never in the fetch registry, not a change to one that was:
`utilities/audit-logs-changelog`. Vendored, generated, and wrapped as
`client.auditLogs` — see [`docs/audit-logs.md`](./audit-logs.md).

| Service | Upstream path | Operations |
|---|---|---|
| Audit Logs (Changelog) | `utilities/audit-logs-changelog` | 1 (`GET /changelog/{tenant}/changelogs`) |

The spec needed no patching, and the whole surface is **one paginated read**.
The SDK now vendors **44** services.

Two behaviours worth knowing, both documented only in the spec's prose rather
than in its schema: a query without a conjunctive `occurredAt` lower bound gets
a silent **30-day trailing window**, and `entityId` without `entity` is a `400`
rather than an empty page.

The same fetch run also showed drift in `import-service` (new `duplicateKeys` /
`unresolvedParents` counters and a `sourceIssues` array on `stats`). That is not
part of this entry — the scheduled api-sync had already vendored it, which is
the arrangement working as intended: the daily job carries drift, feature
branches carry services.

## 2026-07-24 — registered the 5 remaining specs

Audited `fetch-specs.ts` against Emporix's
[list of API services](https://developer.emporix.io/api-references/quickstart/list-of-api-services)
and the `emporix/api-references` repo tree. Five services had **no vendored
spec** and were added to the fetch registry (vendored + generated types):

| Service | Upstream path | Note |
|---|---|---|
| OAuth Service | `authentication/oauth-service` | |
| Site Settings Service | `configuration/site-settings-service` | backs the hand-written `site` service |
| Invoice Service | `orders/invoice` | `api.yaml` extension |
| Quote Service | `quotes/quote` | `api.yaml` extension |
| Session Context Service | `users-and-permissions/session-context` | backs the hand-written `session-context` service |

Three upstream specs use an `api.yaml` (not `.yml`) extension — the reason they
were missed by earlier audits. The SDK now vendors **all 43** listed services.

**Facades (follow-up):** `site` and `session-context` already had services (now
backed by the generated types). Added `client.invoices` (invoice-generation
jobs) and `client.quotes` (quotes CRUD + PDF + history, with a
`client.quotes.reasons` config sub-resource). **oauth-service is intentionally
not wrapped** — its only endpoint is the `POST /oauth/token` client-credentials
grant, which the SDK auth core (`DefaultTokenProvider`) already owns; a second
public path would duplicate it.

## 2026-07-24 — synced (ai-service full parity)

Re-vendored specs; only `ai-service` changed (**6 new endpoints, 0 removed, 0
newly deprecated**) — the OAuth-config CRUD. Alongside the sync, the SDK's
`AiService` facade was brought to **full parity** with the ai-service spec.

### Endpoints

- **ai-service** — new `…/agentic/oauths` CRUD (list/search/get/upsert/patch/delete).
  SDK: added `ai.oauths`, plus the previously-unbound `ai.tools`, `ai.tokens`,
  `ai.mcpServers` (CRUD), `ai.jobs`, `ai.templates`, `ai.logs`, `ai.analytics`,
  and `ai.listModels` / `ai.listCommerceEvents` / `ai.uploadAttachment` /
  `ai.exportAgents` / `ai.importAgents`. 44 operations total.

## 2026-07-21 — synced (agentic streaming + conversations)

Re-vendored all specs; 13 changed. **5 new endpoints, 0 removed, 0 newly
deprecated.** Also fixed a transient upstream defect in `schema.yml` (see the
generation-hardening work in the api-sync workflow); the defect was later
corrected upstream, so no local spec patch remains active.

### Endpoints

- **ai-service** — new `POST …/agentic/chat-stream` (Server-Sent Events),
  `GET …/agentic/conversations`, `POST …/agentic/conversations/search`. SDK:
  added `ai.chatStream` (backed by the new `HttpClient.requestStream` SSE core
  capability), `ai.listConversations`, `ai.searchConversations`.
- **category** — new `POST …/category-trees/{rootCategoryId}/rebuild`. SDK:
  added `category.rebuildTree`.
- **schema** — new `PATCH …/custom-entities/{type}/instances/bulk`. SDK: added
  `schema.bulkPatchInstances` (207 per-item results).

### Tracked, no SDK action

- The 11 endpoints carrying `deprecated: true` were all already deprecated at
  the 2026-06-18 baseline. The two the SDK wraps (`indexing.reindex`,
  `ragIndexer.reindex`) already carry `@deprecated`; the 8 `iam` ones have no
  facade. `category.tree` already targets the non-deprecated `/category-trees`.

## 2026-06-18 — synced (reindex-jobs migration + deprecation sweep)

Baseline sync; vendored all 38 specs and wrote the initial sync manifest.

### Endpoints

- **indexing** — `POST /indexing/{tenant}/reindex` deprecated (removal **2026-12-01**); new
  `POST /indexing/{tenant}/reindex-jobs` (+ `GET …/reindex-jobs`, `GET …/reindex-jobs/{id}`).
  SDK: added `indexing.createReindexJob` / `listReindexJobs` / `getReindexJob`; `@deprecated`
  on `indexing.reindex`.
- **ai-rag-indexer** — `reindex` deprecated (removal **2026-12-01**) → use indexing
  `reindex-jobs` with `rag: true`. `filter-metadata` response fields `name`/`description`
  deprecated. SDK: `@deprecated` on `ragIndexer.reindex` (already noted on the filter fields).

### Whole services

- **sepa-export** — all endpoints deprecated (removal **2026-08-24**). SDK: `@deprecated` on
  `SepaExportService`.
- **pick-pack** — all endpoints deprecated (removal **2026-08-24**). SDK: `@deprecated` on
  `PickPackService`.

### Fields

- **approval** — `totalPrice.amount`, `subTotalPrice.amount`, `itemYrn`, `itemPrice.amount`
  deprecated (removal **2026-11-30**) → `netValue`/`grossValue`/`taxValue`, `itemId`,
  `calculatedPrice`+`unitPrice`. SDK: carried via generated `@deprecated`; documented in
  `approval-types.ts`.

### Tracked, no SDK action

- **availability** — only the *location-management* endpoints are deprecated (removal
  **2026-09-01**); the SDK does not wrap them. The product availability endpoints used by
  `availability.get` / `getMany` are current (the availability spec is now fetched + vendored).
- **supplier** — whole service deprecated (removal **2026-09-01**). No SDK surface.
- **iam** — roles/permissions/resources model deprecated (removal **2026-10-01**). No SDK
  surface (the iam spec is vendored but not wrapped).
