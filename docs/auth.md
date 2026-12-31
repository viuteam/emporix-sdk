# Authentication

## Token kinds

| Kind | Who owns it | How it's obtained |
| --- | --- | --- |
| `service` | SDK | `POST /oauth/token` `client_credentials` with `credentials.backend` (or a named `custom` set). No refresh token — re-auth on expiry. |
| `anonymous` | SDK | `GET /customerlogin/auth/anonymous/login?tenant&client_id` using `credentials.storefront.clientId` (no secret). Carries a `sessionId`; refreshed via `/anonymous/refresh` to keep the same session. |
| `customer` | Caller | `POST /customer/{tenant}/login` returns it (SDK maps wire `accessToken` → `customerToken`, also exposes `saasToken`, `refreshToken`). |
| `raw` | Caller | An exact token, passed through verbatim — escape hatch for SSO / token-exchange. |

> **`saasToken`** (from `customers.login()`) is a separate JWT, **not** an
> `AuthContext`. It is required as the `saas-token` header for a logged-in
> customer checkout — see [`checkout.md`](./checkout.md). The SDK redacts it
> from all logs.

Build them with `auth.service(name?)`, `auth.anonymous()`,
`auth.customer(token)`, `auth.raw(token)`. The `AuthContext` is the **last
argument of every service method** and is **never stored on the client** — one
`EmporixClient` safely serves many concurrent shoppers (SSR, edge, multi-tenant
single process).

## SDK-managed vs caller-managed

- **SDK-managed** (`service`, `anonymous`): the SDK fetches, caches, and on a
  401 invalidates → refreshes → retries **once**. Anonymous refresh uses the
  refresh endpoint so `sessionId` is preserved.
- **Caller-managed** (`customer`, `raw`): returned verbatim; a 401 is **not**
  retried — it propagates as `EmporixAuthError` so you can re-login or refresh
  externally. `customers.refresh({ refreshToken, saasToken? })` is available
  when you choose to (authorized with an anonymous token; same `sessionId`,
  no new `saas_token`). In React, `useCustomerSession().refreshSession()`
  wires this up. `customers.logout(auth)` invalidates the customer token
  server-side (`GET /customer/{tenant}/logout`); `useCustomerSession().logout()`
  does this best-effort before clearing the local session.

By default a `customer` 401 propagates. You can opt in to reactive auto-refresh
— see below.

## No token in the browser: proxy mode

With `proxy` in the config, none of the above runs in the browser. The SDK
requests no token, sends no `Authorization` header, and leaves a 401 to
`proxy.onUnauthorized`. A Backend for Frontend on the same origin holds the
tokens and attaches them to each call it forwards. `auth.customer()` and
`auth.anonymous()` are still accepted, but they no longer decide anything on
the wire, and `auth.service()` throws. See [bff.md](./bff.md).

## Customer token auto-refresh (opt-in)

Customer access tokens are long-lived (Emporix: **30 days**) but do expire and
can be revoked. You can opt in to a **reactive** refresh: on a `customer`-kind
401, refresh once via the stored refresh token and retry the original request.
It is **off by default** — the customer token stays caller-owned.

**React** — set the provider prop:

```tsx
<EmporixProvider
  client={client}
  storage={storage}
  autoRefreshCustomerToken
  onCustomerSessionExpired={() => {
    // refresh impossible (no/expired refresh token) — drive logout/redirect.
    // May fire more than once (once per failed in-flight request) — make it idempotent.
  }}
>
```

When enabled, a customer 401 triggers `GET /customer/{tenant}/refreshauthtoken`
(authorized with the SDK's anonymous token), the new `customerToken` +
rotated `refreshToken` are written to storage, and the request is retried with
the fresh token. B2B `legalEntityId` (from `storage.getActiveLegalEntityId()`)
is preserved across the refresh. Telemetry: an `auth.refresh { kind: "customer" }`
event is emitted (success or failure).

**Non-React / core** — register a refresher directly:

```ts
client.setCustomerTokenRefresher({
  refresh: async (expiredToken) => {
    // return a fresh customer token, or null to give up (401 then propagates)
    const s = await client.customers.refresh({ refreshToken: myStoredRefreshToken });
    persist(s.customerToken, s.refreshToken);
    return s.customerToken;
  },
});
// client.setCustomerTokenRefresher(null) to disable.
```

Guarantees and limits:

- **Single-flight.** Concurrent customer-401s share **one** refresh — Emporix
  rotates the refresh token, so parallel refreshes would invalidate each other.
- **Retry-once.** A request is refreshed at most once; if it still 401s, the
  error propagates.
- **`saasToken` is not restored** by auto-refresh (it is not persisted and the
  refresh response omits it) — re-login to restore `saas-token` continuity.
- **`requestRaw` is not covered** (binary/redirect endpoints).
- On the server, create the client **per request** — the refresher registry is
  per-client, so a shared instance must not carry per-user customer tokens.

## Persisting anonymous sessions

The SDK can persist the anonymous refresh token + `sessionId` across page
reloads. Wiring is automatic when you use `EmporixProvider` from
`@viu/emporix-sdk-react` together with a persistent `EmporixStorage` backend
(`createLocalStorageStorage()` or `createCookieStorage()`).

How it works:

- On mount, `EmporixProvider` calls `client.tokenProvider.attachAnonymousStore`
  with an adapter that reads/writes `EmporixStorage.getAnonymousSession` /
  `setAnonymousSession`.
- On the first anonymous-token need, `DefaultTokenProvider` seeds its in-memory
  session from the store. Without a stored access token the seeded session has
  `expiresAt: 0`, which forces the next call to take the **refresh** path —
  preserving `sessionId`.
- After every successful refresh or fresh login, the SDK writes the rotated
  `{ refreshToken, sessionId, accessToken, expiresAt }` back to the store.
- On `invalidateAnonymous()`, the SDK calls `store.write(null)`.

`accessToken` and `expiresAt` are optional in `StoredAnonymousSession`, and the
two backends make opposite choices on purpose:

| Host | Persists the access token? | Why |
|---|---|---|
| `@viu/emporix-sdk-react` (browser) | **no** | the client is long-lived and holds the token in memory; persisting it would only put a bearer token where JavaScript can read it |
| `@viu/emporix-sdk-next` (server) | **yes**, httpOnly | the guest client lives for one request, so without it every request redeems the refresh token for a token it already has — one billed API call per page view |

A store may return `accessToken` only together with a future `expiresAt`; either
one alone is treated as «no token» and the next call refreshes. A stored token
that the tenant revoked early, or one an out-of-sync clock made look valid, comes
back as a 401, which `HttpClient` answers with `expireAnonymous()` plus one retry
— the failure mode is a refresh, not an error.

Implication for storefronts: a guest cart created in one tab is still
accessible after a browser reload (or a new tab) for as long as the refresh
token is valid (Emporix: 24h). If the refresh fails (expired), the SDK falls
back to a fresh login (new `sessionId`) and the old cart becomes inaccessible
— surface this as a "discard cart" UI prompt.

**Security note:** the anonymous refresh token is stored client-side
(`localStorage` or a non-HttpOnly cookie) and is exposed to XSS in the same way
the customer access token is. The 24-hour TTL limits damage. The SDK never
puts it in a custom header or URL outside of the `/anonymous/refresh` call.

The same wiring is offered via the `AnonymousSessionStore` interface in
`@viu/emporix-sdk`; non-React hosts can implement it directly.

## Customer cart on login

When a customer logs in (or signs in via SSO / token-exchange), the SDK can automatically pull their open Emporix cart and merge any guest cart that was already in storage. This is wired in `useCustomerSession.login()` / `socialLogin()` / `exchangeToken()`; no consumer code change is required.

The flow:

1. `POST /customer/{tenant}/login` (or the SSO equivalent) → access token (+ saas, refresh) → `storage.setCustomerToken(...)`.
2. `GET /cart/{tenant}/carts?siteCode=<from storefront.context>&create=true` (customer auth) → returns the open customer cart, or creates one.
3. If `storage.getCartId()` held an anonymous cartId from before login: `POST /cart/{tenant}/carts/{customerCartId}/merge` with `{ carts: [anonCartId] }` → anonymous cart goes `CLOSED`, items are folded into the customer cart per Emporix's deterministic merge rules.
4. `storage.setCartId(customerCartId)`.

This is **best-effort** — if any of steps 2–3 fail, the user is still logged in. Failures are silently caught so login never blocks on cart trouble. Cart-merge conflicts (same item in both carts, etc.) are resolved server-side per the rules in [Emporix's Carts overview](https://developer.emporix.io/ce/core-commerce/carts).

Emporix's constraint: **one open cart per customer per `siteCode` / `type` / `legalEntityId` tuple** (cart type defaults to `shopping`). The SDK's onboarding flow respects this.

**Skip condition:** if the `EmporixClient` was created without `credentials.storefront.context.siteCode`, the onboarding block is a no-op. Set `siteCode` in the storefront context (same place the SDK reads it for anonymous-login context) to enable.

**Note on `signup`:** the SDK's `customers.signup` returns a `Customer`, not a session. The user must follow signup with `login()` (or an SSO flow); the cart-onboarding then runs on that subsequent login. There is no separate signup-time onboarding step.

## The anonymous → login → cart-merge flow

The anonymous token's `sessionId` is what links a guest cart to the customer
after login. `customers.login(creds, { anonymousToken })` threads the anonymous
token so the session (and its cart) survives — **omitting it silently creates a
new session and loses the cart** (this is why the Emporix Java SDK warns about
it). After login, merge with:

```ts
await sdk.carts.merge(anonymousCartId, auth.customer(customerToken));
```

`carts.merge` requires a `customer` context (the merge target is the customer's
cart). In React, `useCustomerSession().login` and the cart hooks coordinate this
for you.

## Per-method defaults

See the table in [`../packages/sdk/README.md`](../packages/sdk/README.md#authcontext-per-method).
Cart methods have **no default** — you must pass `customer` or `anonymous`
explicitly; the SDK refuses to guess which cart to act on.

## Custom credential sets

```ts
new EmporixClient({
  tenant: "t",
  credentials: {
    backend: { clientId, secret },
    custom: { partner: { clientId, secret, scope: "product.product_read" } },
  },
});
await sdk.products.list(undefined, auth.service("partner"));
```

## SSO / token exchange

The SDK supports both Emporix customer SSO flows directly:

- **Authorization Code (SSO):** the storefront performs the IdP redirect and
  PKCE itself, then calls `customers.socialLogin({ code, redirectUri,
  codeVerifier?, sessionId?, siteCode? })` (default `anonymous` auth). Emporix
  has no `/authorize` endpoint — only the code exchange is the SDK's concern.
- **RFC 8693 Token Exchange:** `customers.exchangeToken({ subjectToken,
  config?, siteCode? })` exchanges an external IdP JWT for an Emporix session
  (default `anonymous` auth; `config` selects a per-site IdP config).

`siteCode` only applies to site-scoped accounts; see the next section.

Both return a `CustomerSession` (the caller then uses `auth.customer(token)`),
and `useCustomerSession().socialLogin` / `.exchangeToken` store it like
`login`. Registering the IdP / trusted issuer is a manual Emporix-support
provisioning step, not an SDK config. Note the platform quirk: `expires_in`
is a string from `socialLogin` and an integer from `exchangeToken` — the SDK
normalizes both to a number. `auth.raw(jwt)` and a custom `tokenProvider`
remain available for any flow the SDK does not model.

### Signing keys from `jwks_uri` (since the 2026-12-28 spec)

A `tokenExchange` config entry can carry a `jwks_uri` (it then also needs
`issuer` and `audience`; adding it is again an Emporix-support step). Emporix
verifies the subject token against the IdP's current signing keys, loaded from
that address, so a key rotation no longer needs a configuration change. Two
consequences for callers of `customers.exchangeToken`:

- When the keys cannot be loaded, Emporix answers `502`. The SDK throws
  `EmporixServerError` with `status === 502` and
  `body.error === "token_exchange_keys_unavailable"`. The call is a `POST`,
  so the SDK does not retry it; retrying is the caller's decision.
- The keys are cached. A token signed with a freshly rotated key can be
  rejected until the cache expires.

Entries without `jwks_uri` behave as before and never answer this `502`.
Unverified against a live tenant.

## Site-scoped customer accounts (`customerAccountScope: SITE`)

The tenant configuration key `customerAccountScope` decides how Emporix
identifies a customer account. It is `TENANT` unless changed: one email
address, one account in the whole tenant. With `SITE`, the same email address
can have a separate account on each site, and every new customer gets an
immutable **owning site** (`Customer.siteCode`). A changed value can take up to
an hour to apply.

In a `SITE` tenant, the auth calls have to name the site. In a `TENANT` tenant
they must **not**: sending a site there is rejected.

| Call | Where the site goes | `SITE` tenant without it | `TENANT` tenant with it |
|---|---|---|---|
| `customers.signup` | top-level `siteCode` (not `customerDetails.siteCode`, which is always `400`) | `400` | `400` |
| `customers.login` | `siteCode` in the body | `401` | `401` |
| `customers.requestPasswordReset` | `site` | `401` | accepted; only picks the reset-link URL |
| `customers.resendActivation` | `siteCode` | `400` | `400` |
| `customers.socialLogin` / `exchangeToken` | `siteCode`, or the `site_code` of the selected config entry; `siteCode` wins | `400` | `400` |

```ts
const session = await client.customers.login({
  email: "jane@example.com",
  password,
  siteCode: "dealer_a",
});
```

The customer token then carries that site (`validateToken().siteCode`), and the
other services enforce it:

- **cart**: `carts.getCurrent` may omit `siteCode` — Emporix then uses the
  owning site, or the tenant's default site. A cart on a different site than
  the token answers `403`; `getCurrent({ create: true })` with a foreign
  `siteCode` answers `404`, so it returns `null`. `carts.changeSite` cannot move
  such a customer's cart, and `carts.update` ignores `siteCode` in the body.
- **checkout**: a cart or quote on another site than the token is rejected with
  `403`.
- **orders**: the customer's order list only shows orders on the token's site;
  an order on another site, or on none, answers `403`.
- **errors to expect**: signup and login answer `503` when Emporix cannot read
  the scope configuration or the site settings. Retry those later.

## Login and password status codes (since the 2026-12-30 spec)

Emporix changed the status codes of the login and password calls so a response
no longer reveals whether an account exists. If your storefront branches on
the old codes, update it:

| Call | Case | Before | Now | SDK error |
|---|---|---|---|---|
| `customers.login` | unknown email, wrong password | `401` | `401` (same body for all cases) | `EmporixAuthError` |
| `customers.login` | account temporarily locked after too many failed attempts | `403` | `401` | `EmporixAuthError` |
| `customers.login` | account without a password | `400` | `401` | `EmporixAuthError` |
| `customers.login` | correct password, customer inactive or on hold | `403` | `403` | `EmporixForbiddenError` |
| `customers.changePassword` | locked account / account without a password | `403` / `400` | `401` | `EmporixAuthError` |
| `customers.changePassword` | wrong current password | — | `401` (now documented) | `EmporixAuthError` |
| `customers.requestPasswordReset` | unknown email | `404` | `204` (no email sent) | — resolves |
| `customers.requestPasswordReset` | inactive customer | `403` | `204` (no email sent) | — resolves |

On a login form, show one message for every `401` and a separate "account
unavailable" message for `403`.

**A wrong password can count twice.** `customers.login` defaults to anonymous
auth, which the SDK manages: it reads a `401` as a stale anonymous token,
re-authenticates and replays the request once. Since Emporix answers wrong
credentials and a locked account with `401` too, one failed attempt reaches the
server twice and brings the temporary lock closer. Pass the anonymous token
yourself — it is then caller-owned and sent exactly once:

```ts
const anon = await client.customers.anonymous();
const session = await client.customers.login(
  { email, password },
  { anonymousToken: anon.accessToken },
);
```

The same applies to `customers.changePassword` when a customer-token refresher
is registered (`client.setCustomerTokenRefresher`, or React's
`autoRefreshCustomerToken`): a wrong current password triggers a refresh and a
replay. Unverified against a live tenant; the replay itself is pinned by a unit
test.

## Inspecting a token you did not mint

`customers.validateToken(auth)` asks the tenant what a customer token actually
carries — `scope` (space-separated), `sessionId`, `email`, `legalEntityId`,
`siteCode` (the token's site; an empty string for a token without one) and
`expires_in`:

```ts
const details = await client.customers.validateToken(auth.customer(token));
if (details.legalEntityId) { /* a B2B-scoped token */ }
```

It is a **check, not a predicate**: an invalid or expired token answers `401`,
which surfaces as `EmporixAuthError` rather than a falsy result.

Reach for it when the token came from somewhere else and you need its scopes
before deciding what to render — an SSO exchange, or a Managed Dashboard host
handing your module a token whose permissions you do not control (see
[react.md](./react.md#managed-dashboard-module-host-owned-token)). For a token
the SDK minted itself the call is redundant; you already know its scopes.

## Refresh with `legalEntityId` (B2B scope)

`customer.refresh({ refreshToken, legalEntityId })` re-issues a customer token scoped to the given legal entity. Omitting `legalEntityId` re-issues a non-scoped (B2C) token. Used internally by `setActiveCompany` in React; can be called directly from non-React hosts.

See [docs/b2b.md](./b2b.md) for the active-company model.

## `saas-token` on order reads

`client.orders.listMine` and `client.orders.get` accept an `opts.saasToken` that is forwarded as the `saas-token` header (mirrors `checkout.placeOrder`). For tenants that require dual-token reads, pass the `saasToken` returned by `customers.login`. See [docs/orders.md](./orders.md).
