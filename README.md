# emporix-sdk

[![CI](https://github.com/viuteam/emporix-sdk/actions/workflows/pr-check.yml/badge.svg?branch=main)](https://github.com/viuteam/emporix-sdk/actions/workflows/pr-check.yml)
[![@viu/emporix-sdk](https://img.shields.io/npm/v/@viu/emporix-sdk?label=%40viu%2Femporix-sdk)](https://www.npmjs.com/package/@viu/emporix-sdk)
[![@viu/emporix-sdk-react](https://img.shields.io/npm/v/@viu/emporix-sdk-react?label=%40viu%2Femporix-sdk-react)](https://www.npmjs.com/package/@viu/emporix-sdk-react)
[![@viu/emporix-mixins](https://img.shields.io/npm/v/@viu/emporix-mixins?label=%40viu%2Femporix-mixins)](https://www.npmjs.com/package/@viu/emporix-mixins)
[![@viu/emporix-sdk-next](https://img.shields.io/npm/v/@viu/emporix-sdk-next?label=%40viu%2Femporix-sdk-next)](https://www.npmjs.com/package/@viu/emporix-sdk-next)
[![@viu/emporix-sdk-angular](https://img.shields.io/npm/v/@viu/emporix-sdk-angular?label=%40viu%2Femporix-sdk-angular)](https://www.npmjs.com/package/@viu/emporix-sdk-angular)
[![license](https://img.shields.io/npm/l/@viu/emporix-sdk)](./LICENSE)
[![node](https://img.shields.io/node/v/@viu/emporix-sdk)](https://nodejs.org)

TypeScript SDK for the [Emporix Commerce Engine](https://developer.emporix.io),
shipped as a pnpm workspace monorepo.

## Packages

| Package | Description |
| --- | --- |
| [`@viu/emporix-sdk`](./packages/sdk) | Core, framework-agnostic SDK: auth, HTTP, logging + the full Emporix service surface — **catalog** (Product, Category, Price, Brand, Label, Catalog), **cart & checkout** (Cart, Checkout, Payment, Coupon, Tax, Shipping, Fee), **orders & fulfilment** (Orders, SalesOrders, Quote, Invoice, Returns, Availability, Indexing), **customers & B2B** (Customer, CustomerAdmin, Companies, Contacts, Locations, CustomerGroups, Approval, RewardPoints, Segment, IAM), and **platform** (Site, SessionContext, TenantConfig, ClientConfig, Media, Schema, Search, Webhooks, SequentialId, UnitHandling, Country, Currency, Vendor, ShoppingList, CloudFunctions, AI, RagIndexer, Import, AuditLog) |
| [`@viu/emporix-sdk-react`](./packages/react) | React bindings: provider, hooks, storage adapters, SSR helpers |
| [`@viu/emporix-sdk-angular`](./packages/angular) | Angular bindings: `provideEmporix`, signal-based `inject*` over TanStack Query, site context, customer session and B2B company context (`injectEmporixCompany`, `injectCompanySwitch`). Built with tsup rather than `ng-packagr` because it holds no decorators |
| [`@viu/emporix-mixins`](./packages/mixins) | Generic, tenant-agnostic toolkit to resolve Emporix mixins as typed values and keep them in sync with the Schema Service (runtime accessor + pluggable sources + `emporix-mixins` codegen CLI) |
| [`@viu/emporix-sdk-next`](./packages/next) | Next.js server bindings: URL-derived cache tags, cookie- or store-backed session for RSC and Server Actions, a **server-first mode** that keeps every Emporix token out of the browser (login, token proxy, site detection), service-account clients, webhook-driven `revalidateTag`. Needs no React. |

Eight runnable examples live in [`examples/`](./examples) — see its
[README](./examples/README.md) for which one answers which question:

| Example | Shows |
|---|---|
| [`node-server`](./examples/node-server) | the SDK with no React at all |
| [`vite-spa`](./examples/vite-spa) | the smallest React integration (CSR) |
| [`storefront-demo`](./examples/storefront-demo) | a complete storefront, catalog → checkout → account (**places real orders**) |
| [`next-app-router`](./examples/next-app-router) | Next 16 with client-side hooks |
| [`next-server-first`](./examples/next-server-first) | Next 16 with **no Emporix token in the browser** |
| [`md-module`](./examples/md-module) | an Emporix **Managed Dashboard module** — the host owns the customer token |
| [`angular-storefront`](./examples/angular-storefront) | the smallest Angular integration — a test rig for the AOT production build, not a demo |
| [`angular-storefront-demo`](./examples/angular-storefront-demo) | the Angular counterpart of `storefront-demo` (**places real orders**) |

Example packages are private and never published.

## Install

```bash
pnpm add @viu/emporix-sdk
# React bindings (peer deps: react, @tanstack/react-query v5)
pnpm add @viu/emporix-sdk-react @tanstack/react-query react
# Next.js server bindings — no React needed, not even for the session
pnpm add @viu/emporix-sdk-next next
# Angular bindings (peer deps: @angular/core >=20 <23, TanStack Angular Query)
pnpm add @viu/emporix-sdk-angular @tanstack/angular-query-experimental
# Typed mixins (optional — runtime accessor + codegen CLI)
pnpm add @viu/emporix-mixins
```

## Quick start

```ts
import { EmporixClient, auth } from "@viu/emporix-sdk";

const sdk = new EmporixClient({
  tenant: "mytenant",
  credentials: {
    backend: { clientId: "...", secret: "..." },
    storefront: { clientId: "..." },
  },
});

const products = await sdk.products.list();                 // anonymous
const { customerToken } = await sdk.customers.login({ email, password });
const me = await sdk.customers.me(auth.customer(customerToken));
```

See [`packages/sdk/README.md`](./packages/sdk/README.md),
[`packages/react/README.md`](./packages/react/README.md),
[`packages/angular/README.md`](./packages/angular/README.md),
[`packages/next/README.md`](./packages/next/README.md), and
[`packages/mixins/README.md`](./packages/mixins/README.md) for full guides, plus
[`docs/auth.md`](./docs/auth.md), [`docs/logging.md`](./docs/logging.md),
[`docs/react.md`](./docs/react.md), [`docs/angular.md`](./docs/angular.md),
[`docs/next.md`](./docs/next.md), and [`docs/`](./docs) for per-service guides
(b2b, checkout, media, availability, returns, coupon, reward-points, approval, …).

## Development

```bash
nvm use          # picks Node 26 from .nvmrc (matches CI primary)
pnpm install
pnpm build       # library packages — before typecheck: examples check against dist/
pnpm typecheck   # repo-wide (packages + examples)
pnpm test        # library packages + the md-module and next-server-first suites
```

CI exercises Node 22, 24 and 26 in the PR-check matrix; release, e2e and the
other single-version workflows run the version in `.nvmrc` (Node 26, the
active LTS). The published packages support the
Node LTS lines 22, 24 and 26: `engines.node: "^22.12.0 || ^24.0.0 || >=26.0.0"`
— that's the support contract for consumers, not a development requirement.
Building the packages needs a little more: tsup 9 requires Node 22.18+, 24.11+
or 26 (the root `package.json`'s `engines`).

Root `build`/`lint` are scoped to `./packages/*` (the publishable libraries);
root `test` adds the two examples with real suites, `md-module` and
`next-server-first`. `release.yml` runs build, typecheck and test before it
publishes, so a broken example blocks a release too.

## Releases — two-PR Changesets model

Versions are driven by [Changesets](https://github.com/changesets/changesets),
**not** commit messages (Conventional Commits are enforced only for history
hygiene — see [`CONTRIBUTING.md`](./CONTRIBUTING.md)).

1. Every PR that changes a file under `packages/*` — any file, not only
   `src/**` — adds a changeset (`pnpm changeset`). CI enforces this with
   `pnpm changeset status`; a PR that releases nothing is labelled `no-release`
   or carries an empty changeset (`pnpm changeset --empty`).
2. Merging to `main` with unconsumed changesets makes the Changesets action
   open/update a **`chore(release): version packages`** PR (version bumps +
   changelog).
3. Merging that PR publishes the changed packages to npm with provenance and
   creates GitHub releases.

Example packages (`@viu/emporix-examples-*`) are ignored by Changesets.

## Authors

- **Dominic Fritschi** — _Maintainer_ — [VIU](https://www.viu.ch)
- **Andreas Nebiker** — _Contributor_ — [VIU](https://www.viu.ch)
- The **Team at VIU** — _Contributors_ — [VIU](https://www.viu.ch)

## License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.
