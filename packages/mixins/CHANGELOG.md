# @viu/emporix-mixins

## 2.0.1

### Patch Changes

- Updated dependencies [[`53a00ce`](https://github.com/viuteam/emporix-sdk/commit/53a00ce88fce4805391e57b927c62d56c516796e), [`3e06a8d`](https://github.com/viuteam/emporix-sdk/commit/3e06a8df7e0fac21a74bf81e5fe7293e90204b1b), [`a278cc2`](https://github.com/viuteam/emporix-sdk/commit/a278cc2798c3c250857a90ca26fcd353c65e6896)]:
  - @viu/emporix-sdk@6.0.0

## 2.0.0

### Major Changes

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

## 1.0.3

### Patch Changes

- [#448](https://github.com/viuteam/emporix-sdk/pull/448) [`bea8e7c`](https://github.com/viuteam/emporix-sdk/commit/bea8e7c75911735ddd2f9ab21e5f74a271b6cacd) Thanks [@amnael1](https://github.com/amnael1)! - fix(mixins): read schema attributes as the Schema Service returns them in the codegen fallback
  
  When the hosted JSON Schema of a mixin cannot be fetched, the codegen converts the schema's attributes instead. That conversion now reads `metadata.required` and `metadata.nullable`, takes `ENUM` values from their `{ value }` objects, and applies an `ARRAY`'s `arrayType` — its element type, `localized`, `nullable` and nested `attributes` — to each item. Before, every array came out as `string[]`, no attribute was ever required, and enum values were objects. Localized attributes are typed too: a localized `OBJECT` as a language-keyed map, a localized `TEXT` as a map or a `{ language, value }[]` array, since the attributes do not say which language schema version the tenant runs.

## 1.0.2

### Patch Changes

- [#422](https://github.com/viuteam/emporix-sdk/pull/422) [`0fa1ab5`](https://github.com/viuteam/emporix-sdk/commit/0fa1ab50e84e199fdd5f8afdd092dfc07831c99c) Thanks [@amnael1](https://github.com/amnael1)! - `schemaService({ types })` keeps the schemas of every listed entity type. It sent only the first one as the Schema Service's `type` filter, so the others were silently left out of the generated types.

## 1.0.1

### Patch Changes

- Updated dependencies [[`f2a70d4`](https://github.com/viuteam/emporix-sdk/commit/f2a70d41709369082cf183cf7db159031c0f549e), [`aa9f411`](https://github.com/viuteam/emporix-sdk/commit/aa9f411308e775efc8f4e17f089fe6316caaeb36), [`4e706dd`](https://github.com/viuteam/emporix-sdk/commit/4e706ddad0dedb17ea17f1d9b1a7d2ec65d1a02c), [`3977a77`](https://github.com/viuteam/emporix-sdk/commit/3977a7767e0dc82fe1f6d70a21d76ac8da7a82e7)]:
  - @viu/emporix-sdk@4.0.0

## 1.0.0

### Patch Changes

- Updated dependencies [[`148e09a`](https://github.com/viuteam/emporix-sdk/commit/148e09a687ad1a33d2451e383527245e2c10333d)]:
  - @viu/emporix-sdk@3.0.0

## 0.2.2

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

## 0.2.1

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

## 0.2.0

### Minor Changes

- [#137](https://github.com/viuteam/emporix-sdk/pull/137) [`9ef7c51`](https://github.com/viuteam/emporix-sdk/commit/9ef7c51d933d9b78be1880ce19d6f7312ffcd20e) Thanks [@amnael1](https://github.com/amnael1)! - Add a type-safe mixin filter builder. `@viu/emporix-mixins` now exports
  `mixinQuery`/`and`/`or`/`raw` to build Emporix `q` filters from generated
  `MixinDescriptor`s, with attribute names and value types checked at compile
  time and the entity carried through `MixinDescriptor<T, E>` / `MixinFilter<E>`.
  Localized attributes are supported via a `{ lang, ... }` operator.
  `products.search` and `useProductSearch` accept a built filter (or a raw
  string); a new `resolveQuery` normalizer enforces the `compoundLogicalQuery`
  (OR) capability gate per service.

## 0.1.0

### Minor Changes

- 7b6f565: feat: initial release — generic mixin resolution + Schema-Service sync

  Runtime accessor (`readMixin` / `writeMixin` / `validateMixin` / `savedMixinVersion`),
  pluggable `MixinSource` adapters (`schemaService` default, `localFiles`,
  `cdnManifest`), and an `emporix-mixins` CLI (`pull` / `generate` / `check`) that
  generates versioned mixin types + a registry into the consumer repo and detects
  version drift.
