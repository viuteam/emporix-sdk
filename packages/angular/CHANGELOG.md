# @viu/emporix-sdk-angular

## 0.9.2

### Patch Changes

- [#504](https://github.com/viuteam/emporix-sdk/pull/504) [`016c90e`](https://github.com/viuteam/emporix-sdk/commit/016c90edaf8e0cd6e444859071a33de4a28cb709) Thanks [@eastagile-tracker](https://github.com/eastagile-tracker)! - fix(cart): split reorders over 200 lines into batches the cart accepts
  
  `useReorder` and `injectOrderMutations().reorder` used to send every re-addable
  line of an order in one `POST /carts/{id}/itemsBatch` call. The endpoint takes
  at most 200 items per request, so reordering a larger order was refused with a
  400 and nothing was added. Both now send consecutive batches of at most 200.
  A rejected entry's error carries its index counted across all batches rather than
  within its batch, and a batch that fails outright after an earlier one landed
  is reported in `errors` instead of thrown, so `added` and the cart refresh are
  not lost. A failure of the first batch still throws, as before.

## 0.9.1

### Patch Changes

- Updated dependencies [[`53a00ce`](https://github.com/viuteam/emporix-sdk/commit/53a00ce88fce4805391e57b927c62d56c516796e), [`3e06a8d`](https://github.com/viuteam/emporix-sdk/commit/3e06a8df7e0fac21a74bf81e5fe7293e90204b1b), [`a278cc2`](https://github.com/viuteam/emporix-sdk/commit/a278cc2798c3c250857a90ca26fcd353c65e6896)]:
  - @viu/emporix-sdk@6.0.0

## 0.9.0

### Minor Changes

- [#468](https://github.com/viuteam/emporix-sdk/pull/468) [`53d295d`](https://github.com/viuteam/emporix-sdk/commit/53d295d202efb30d56c69809590c7958855293b6) Thanks [@amnael1](https://github.com/amnael1)! - feat(repo): support node 22, 24 and 26
  
  The packages now support the Node.js LTS lines 22, 24 and 26, and later LTS lines: `engines.node` is `^22.12.0 || ^24.0.0 || >=26.0.0`.
  
  - **Node 20 is no longer supported.** It has been end of life since 2026-04-30.
  - **The odd lines 23 and 25 are outside the range.** They are not LTS and are end of life.
    - npm and pnpm only warn about this.
    - Yarn 1 and installs with `engine-strict=true` fail.
  - **Node 26**, the active LTS since 2026-10-28, is tested alongside 22 and 24.
  
  There are no API changes. If you run Node 22.12+, 24 or 26, upgrading is a version bump. Bump all `@viu/emporix-*` packages together: their peer ranges move to the new majors, and npm 7+ rejects a mix of old and new majors with `ERESOLVE`. `@viu/emporix-sdk-angular` is still 0.x, so this breaking change is a minor bump there.

### Patch Changes

- Updated dependencies [[`53d295d`](https://github.com/viuteam/emporix-sdk/commit/53d295d202efb30d56c69809590c7958855293b6)]:
  - @viu/emporix-sdk@5.0.0

## 0.8.0

### Minor Changes

- [#467](https://github.com/viuteam/emporix-sdk/pull/467) [`55966c6`](https://github.com/viuteam/emporix-sdk/commit/55966c646b6ac9e1dc7efa252305744ae8581e94) Thanks [@amnael1](https://github.com/amnael1)! - fix(angular): keep one visitor's session out of the next server-rendered request
  
  Under `@angular/ssr` the server imports `appConfig` once and bootstraps a new application from it for every request. `provideEmporix` used to build its storage fallback, query cache, site state and company state when it was called, so every request shared them. In a server render one customer's profile and cart showed up in the next customer's HTML without a call to Emporix, and a guest's render saw the previous customer's token.
  
  - **Per application.** `provideEmporix` now builds that state in provider factories, once per application injector. In the browser nothing changes.
  - **Factories.** `client`, `storage` and `queryClient` also accept a factory that runs once per application, in its injection context, so a storage can be built from `inject(REQUEST)`. The documented setup now passes factories.
  - **Server guard.** On the server, `provideEmporix` throws when a `client`, `storage` or `queryClient` instance already serves another application. The anonymous session lives on the client, and Emporix binds a guest cart to it, so a shared client gives every guest the same cart. Pass factories when you render on the server.
  - **Guest session.** The client's anonymous session is now kept in the storage, as the React provider does, so a guest cart survives a reload.
  
  The query defaults are applied when the application injector is built rather than when `provideEmporix` is called. See "Server-side rendering" in `docs/angular.md`.

## 0.7.0

### Minor Changes

- [#450](https://github.com/viuteam/emporix-sdk/pull/450) [`7cdf646`](https://github.com/viuteam/emporix-sdk/commit/7cdf64631bc3bde704461fe8ba363b4eab3d8b33) Thanks [@amnael1](https://github.com/amnael1)! - feat(angular): support a Backend for Frontend through `provideEmporix({ proxySession })`
  
  For a client built with the SDK's new `proxy` option, `provideEmporix` now does the same as React's `customerSession: "proxy"`:
  
  - **Storage.** It puts a view in front of `storage` whose token slots stay empty, so no token is ever written.
  - **Customer paths.** They run on `PROXY_CUSTOMER_TOKEN`, a marker that is never sent, while `proxySession.authenticated` is true.
  - **Companies.** No company context is bootstrapped, and a company switch reports an error.
  - **`injectCustomerSession`.** `login` and `logout` call `proxySession.login` / `.logout` and reject without them. `confirmSignup` and `refreshSession` reject.
  
  A 401 goes to the client's own `proxy.onUnauthorized`. Passing `proxySession` with a client that is not in proxy mode throws. See `docs/bff.md`.

## 0.6.1

### Patch Changes

- [#448](https://github.com/viuteam/emporix-sdk/pull/448) [`9dbb999`](https://github.com/viuteam/emporix-sdk/commit/9dbb999817a6b153bbf98d903cffaadc315c66a1) Thanks [@amnael1](https://github.com/amnael1)! - fix(react): match the active language against the site's languages regardless of case
  
  Emporix compares language codes without regard to case since 2026-11-09 and accepts codes such as `en-NL`. The site state now does the same: a stored or active language that the site lists in another case — `en-nl` on a site with `en-NL` — is kept in the site's spelling, in storage too, instead of being replaced by the site's default language. This applies on mount and when switching sites, in both the React provider and the Angular site state.

## 0.6.0

### Minor Changes

- [#431](https://github.com/viuteam/emporix-sdk/pull/431) [`1321bdd`](https://github.com/viuteam/emporix-sdk/commit/1321bddbb9851eeb719757ed06093c66ea55ae44) Thanks [@amnael1](https://github.com/amnael1)! - Filter the category trees.
  
  - **`categories.listTrees(params, auth)`** sends the three filters the specification declares on `GET /category-trees`, which `tree()` never sent. `type` (`STANDARD` or `CLASSIFICATION`) arrived with the 2026-10-26 specification; `categoryIds` and `showUnpublished` were there before. `tree(auth)` keeps working and is `listTrees({}, auth)`. The new `CategoryTreeListParams` type is exported.
  - **`categoryIds`** goes out comma-joined. Emporix reads that like the repeated form, which was checked against a live tenant. An empty list matches nothing and sends no request.
  - **`showUnpublished`** needs `category.category_read_unpublished`. An anonymous token is refused with 403.
  - **`useCategoryTree({ filter })` and `injectCategoryTree({ filter })`** pass a filter through. Angular takes it as a signal. Each filter gets its own cache entry. Without a filter, the cache key is unchanged.
  - **Filter by `type` with care.** On the `viu` tenant on 2026-10-27, 27 trees came back for neither `STANDARD` nor `CLASSIFICATION`, only unfiltered.

## 0.5.0

### Minor Changes

- [#422](https://github.com/viuteam/emporix-sdk/pull/422) [`508a6c7`](https://github.com/viuteam/emporix-sdk/commit/508a6c71dcfb2049f53cd5fb8716eae984875c9d) Thanks [@amnael1](https://github.com/amnael1)! - **Type change — `salesOrders.update` resolves to `void`.** The `PATCH` answers `204` without a body, so it always resolved to `undefined` despite promising an `Order`. `useUpdateSalesOrder` (React) and `updateSalesOrder` of the Angular order mutations follow; both still invalidate the sales-order queries, so a mounted read refetches the order. Code that read the result was already broken; it now fails to compile instead.

### Patch Changes

- [#422](https://github.com/viuteam/emporix-sdk/pull/422) [`0bdd13a`](https://github.com/viuteam/emporix-sdk/commit/0bdd13a7d906853941958d8cf95c6331984b52f8) Thanks [@amnael1](https://github.com/amnael1)! - Variants of both models.
  
  - **`listVariantChildren` finds dynamic variants.** It searched only `productType:VARIANT parentVariantId:<id>`, so a DYNAMIC_VARIANT tree answered `[]`. It now also searches `parentVariantPath:<id>`, which returns the DYNAMIC_VARIANT descendants of every level (checked against a live tenant). Both results are typed as the new `ProductVariant`. `useVariantChildren` and `injectVariantChildren` pick this up.
  - **`Product` covers all five product types.** `VARIANT` and `DYNAMIC_VARIANT` products were missing from the union although every read returns them. `ProductVariant` carries `parentVariantId` and, for dynamic variants, `parentVariantPath`.
  - **`products.get(id, auth)`.** The auth context can go second. `get(id, undefined, auth)` keeps working and is deprecated — its second parameter was never used.

## 0.4.2

### Patch Changes

- [#410](https://github.com/viuteam/emporix-sdk/pull/410) [`22b3bb1`](https://github.com/viuteam/emporix-sdk/commit/22b3bb1af438a35574cc8ba4ae569edb6038a4bb) Thanks [@amnael1](https://github.com/amnael1)! - fix(react): replace a language the active site does not offer, and persist the reset
  
  On mount, a language restored from storage (or passed in or configured) that is not in the active site's `languages` now gives way to the site's `defaultLanguage`. Before, only a missing language was filled, so a language switcher showed a value its options did not contain. Switching to a site that does not offer the active language already reset it, but only in memory: the next reload restored the unsupported language from storage. Both resets are now written to storage. Same fix in `EmporixProvider` and `provideEmporix`.

## 0.4.1

### Patch Changes

- [#385](https://github.com/viuteam/emporix-sdk/pull/385) [`1e22b55`](https://github.com/viuteam/emporix-sdk/commit/1e22b5503c3afe62f323324fa63edb9445137e11) Thanks [@amnael1](https://github.com/amnael1)! - Key the cart, the cart bootstrap, the payment modes and the customer addresses on the active company, as the React bindings do. A switch between two companies dropped the cart id, which put `injectActiveCart` back on its «no cart yet» cache entry — still fresh, not invalidated, and holding the previous company's cart. Payment modes (10-minute stale time) and addresses, which the switch does not invalidate, kept the previous company's answer too.

## 0.4.0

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

- [#362](https://github.com/viuteam/emporix-sdk/pull/362) [`5257a2e`](https://github.com/viuteam/emporix-sdk/commit/5257a2e20d091d0e799f24a6f89e9bca9bfa2d20) Thanks [@amnael1](https://github.com/amnael1)! - fix(angular): `injectActiveCart` forgets a cart the server no longer has
  
  Emporix closes a cart when its order is placed, so another device still holding that id gets a 404 on every read. `injectCart` already dropped the id on that 404, but `injectActiveCart` reads the stored id through its own bootstrap query and did not. An app following the `docs/angular.md` snippet — `injectActiveCart({ create: true })` plus `injectCartMutations()`, no `injectCart` — stayed on the closed cart for good: a stale id is not `null`, so the create path never ran.
  
  `injectActiveCart` now forgets the id the same way: only on a 404, and only while it is still the stored one. The cleared id re-keys the bootstrap, which creates a fresh cart with no error state in between. Any other error keeps the id. Cart writes still never forget, because Emporix answers a missing cart item with the same 404.

## 0.3.0

### Minor Changes

- [#354](https://github.com/viuteam/emporix-sdk/pull/354) [`6e4c051`](https://github.com/viuteam/emporix-sdk/commit/6e4c0515b51285b6bcdddfb7a04de39a94751cc4) Thanks [@amnael1](https://github.com/amnael1)! - feat(sdk): wrap the last four never-built endpoints, and fix employee shopping-list edits
  
  - `orders.listTransitions(orderId, auth, { saasToken? })` — the status transitions the customer may trigger on one of their orders, for example whether it can still be cancelled. React gets `useOrderTransitions(orderId)` and Angular `injectOrderTransitions(orderId)`; both refresh after a cancel or transition.
  - `iam.users.listForVendor(vendorId, auth)` lists a vendor's Management Dashboard users with their groups; `iam.users.removeFromAllGroups(userId, auth)` takes a user out of every group at once.
  - `shoppingLists.getForCustomer(customerId, auth, { name? })` reads one customer's lists.
  
  **Fix:** with a service token, `shoppingLists.addItem`, `removeItem` and `setItemQuantity` now read the target customer's list through `getForCustomer`. They read through `list()`, which for an employee returns every customer's lists and ignores the name — so the first list of that name could belong to another customer, and its items were written into this one. A customer token still reads the caller's own lists.

## 0.2.0

### Minor Changes

- [#346](https://github.com/viuteam/emporix-sdk/pull/346) [`4116654`](https://github.com/viuteam/emporix-sdk/commit/411665451f7bd43e9fa9faca722cee1f7e32c8d8) Thanks [@amnael1](https://github.com/amnael1)! - feat(react): read the customer's segments from `GET /segments/me`
  
  `useMySegments` (React) and `injectMySegments` (Angular) now call
  `client.segments.listMine` instead of `client.segments.list`. The result type is
  unchanged; **the data may differ**:
  
  - segments inherited through the customer's IAM groups are included — groups not
    bound to a legal entity, and groups bound to the customer's current one;
  - only **active** segments are returned.
  
  The generic `GET /segments` the hooks used before does not document either
  behaviour for a customer token, while `/segments/me` is the endpoint Emporix
  documents for "the authenticated customer's segments" since 2026-09-16.
  
  A B2B company switch (`setActiveCompany`) now also invalidates every segment
  read — `useMySegments`, the item/product/category hooks and their Angular
  counterparts. Membership follows the legal entity, directly and through groups
  bound to it, yet a switch used to keep serving the previous company's segments
  until they went stale (five minutes). Both hooks also accept `sort` now.

### Patch Changes

- Updated dependencies [[`f2a70d4`](https://github.com/viuteam/emporix-sdk/commit/f2a70d41709369082cf183cf7db159031c0f549e), [`aa9f411`](https://github.com/viuteam/emporix-sdk/commit/aa9f411308e775efc8f4e17f089fe6316caaeb36), [`4e706dd`](https://github.com/viuteam/emporix-sdk/commit/4e706ddad0dedb17ea17f1d9b1a7d2ec65d1a02c), [`3977a77`](https://github.com/viuteam/emporix-sdk/commit/3977a7767e0dc82fe1f6d70a21d76ac8da7a82e7)]:
  - @viu/emporix-sdk@4.0.0

## 0.1.0

### Minor Changes

- [#301](https://github.com/viuteam/emporix-sdk/pull/301) [`b0549e0`](https://github.com/viuteam/emporix-sdk/commit/b0549e06671a773c4581284c43852124eee8f5a9) Thanks [@amnael1](https://github.com/amnael1)! - feat(angular): add Angular bindings — provideEmporix, 86 signal-based injectables at React parity

  First release of `@viu/emporix-sdk-angular`. One `provideEmporix()` wires the SDK,
  a storage backend and TanStack Query into an Angular application;
  `injectEmporixQuery` and `injectEmporixInfinite` run reads with the same cache
  keys, auth resolution and `enabled` gating as the React bindings — literally the
  same key builder, asserted by test over four site/token combinations.

  Also in this release: the site context as signals with `setSite` / `setCurrency` /
  `setLanguage` (optimistic, with `switchError` and no rollback), and
  `injectCustomerSession` with login, signup, `confirmSignup`, logout and
  `refreshSession` — login included, meaning guest-cart merge and `preferredSite`
  handling, not just a token write.

  `injectCustomerCredentials` covers the account-management operations, split along
  the boundary that matters: `changePassword` and `changeEmail` require a signed-in
  customer, while `confirmEmailChange` and `resendActivation` are anonymous by
  design — their input arrived by email, at a point where there is no session, so
  gating them on a login would make a confirmation link dead. `confirmSignup` sits
  on the session instead and **signs the customer in**, because its response is a
  full session; React's `useConfirmSignup` returns one the caller has no supported
  way to install.

  **Built with tsup, not ng-packagr.** The package exports only functions
  (`inject*`, `provide*`, `InjectionToken`) and contains no decorators, so it needs
  no Angular compiler. Two independent guards keep it that way: an ESLint rule on
  `Decorator` nodes, and a `check:dist` script that greps the built output for
  `ɵɵngDeclare`, `ɵprov`, `ɵfac` and `__decorate`. CI additionally builds an Angular
  22 example with `ng build --configuration production` and the served bundle
  renders a value read back out of Angular's DI — so the artifact is proven to work
  under AOT, not merely to compile.

  Peers: `@angular/core` and `@angular/common` `>=20.0.0 <23.0.0`,
  `@tanstack/angular-query-experimental` `^5.102.0`. **ESM only** — `@angular/core`
  ships no CommonJS entry and Angular applications always bundle, so a CJS half
  would exist for no consumer.

  **Scope: at parity with the React bindings.** 86 injectables covering 109 of
  React's 111 hooks — catalog, cart, checkout, orders, customer, prices, site,
  shopping lists, reward points, coupons, returns, segments, approvals, cloud
  functions, session attributes and the B2B company context.

  The mapping is deliberately not one-to-one: **31 write operations are grouped
  into 11 mutation bundles**, because a component wants one `isPending` for «the
  shopping list is saving», not five. `injectShoppingListMutations()` replaces five
  React hooks; `injectCompanyMutations()` replaces eleven. Every bundle shares one
  `writeBundle`, so the pending flag, the error signal and the post-write
  invalidation cannot drift between areas.

  Two React hooks have no equivalent, both provider infrastructure rather than
  storefront surface: `useEmporixTelemetry` (a React-Query lifecycle union) and
  `useEmporixErrorHandler` (an error-boundary helper; Angular's equivalent is an
  `ErrorHandler` provider, not a hook). Customer-token auto-refresh and SSO
  (`socialLogin` / `exchangeToken`) remain deliberately absent — the first matches
  React's own default of `false`, the second needs an IdP configured at the tenant.

  **Four places this deviates from React on purpose**, each documented in
  `docs/angular.md`:
  - Customer-scoped reads **gate rather than throw**. React's `useShoppingLists`,
    `useMySegments`, `useApprovals`, `useMyReturns` and the reward-point reads throw
    during render when no token is stored; these issue no request and render empty.
  - Session attributes are written with the **live** context. The endpoint is
    `/session-context/{tenant}/me/context/attributes`, so `me` is whoever the bearer
    is — writing anonymously while signed in lands on a different session.
  - The company switch is a **queue, not a race guard**. Two concurrent switches
    both read the refresh token, and Emporix rotates it server-side, so the second
    would spend one the first consumed.
  - The five company reads key under **their own resources**, where React keys four
    under one `"companies"` key — one shared key means adding a location refetches
    every company panel on the page.

  **Breaking within this release** (nothing published yet, so no consumer is
  affected): the two product searches were crossed against React's names and are
  now `injectProductNameSearch` (term search, `products.searchByName`) and
  `injectProductSearch` (filter search, `products.search`).

  One thing to know before writing your first query: **read signals inside
  `injectQuery`'s options callback, not before it.** Read outside, the cache key and
  the `enabled` gate freeze at construction — the symptom is a customer who logs
  out and still sees their own orders.
