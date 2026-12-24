# Products

`client.products` reads the Emporix Product Service. Standard reads: `get`,
`getByCode`, `list` / `listAll`, `search`, `searchByIds`, `searchByCodes`.

## Bulk fetch by id or code

`searchByIds` and `searchByCodes` bulk-fetch via `POST /products/search`,
chunking at 100 (override with `{ chunkSize }`). Order is **not** guaranteed —
re-index the result by `id` / `code`.

```ts
const byId = await client.products.searchByIds(["id1", "id2"]);
const byCode = await client.products.searchByCodes(["SKU-1", "SKU-2"]);
```

`searchByCodes` de-duplicates codes and **drops** any code containing `(`, `)`,
`,`, whitespace, or `"` (logging a warning with the dropped codes), because the
Emporix `q` syntax uses those characters as delimiters and does not support
escaping them in a plain IN-list. An empty input — or one with no safe codes —
returns `[]` without an HTTP call.

In React: `useProductsByCodes(codes, { chunkSize? })` (disabled while `codes` is
empty; 30s stale-time).

## Variant children

Emporix products have a `productType` of `BASIC`, `BUNDLE`, `PARENT_VARIANT`,
`VARIANT` or `DYNAMIC_VARIANT`, and `Product` covers all five. A `BUNDLE` lists
its parts in `bundledProducts[]` as `{ productId, amount }`. `amount` must be
greater than `0` and can be fractional, for example `1.5` (since the 2026-12-21
spec; it was documented as an integer before). Two variant models
exist:

- a `PARENT_VARIANT` product's variants are separate `VARIANT` products that
  reference the parent via `parentVariantId`;
- a `DYNAMIC_VARIANT` tree (e.g. root → colour → size) is `DYNAMIC_VARIANT` on
  every level: `parentVariantId` is the direct parent, `parentVariantPath` lists
  every ancestor up to the root.

`listVariantChildren` finds the variants below a product in either model, typed
as `ProductVariant`. The SDK encapsulates the search queries so you don't build
them by hand.

```ts
// All variants below a product as a flat array (loads every page; default pageSize 200)
const children = await client.products.listVariantChildren("PARENT-1");

// Streaming, page by page — for large variant sets
for await (const variant of client.products.listVariantChildrenAll("PARENT-1")) {
  render(variant);
}

// Dynamic variants: every level comes back — pick the purchasable leaves
const sizes = (await client.products.listVariantChildren("HOODIE")).filter(
  (v) => "sellable" in v && v.sellable,
);
```

A product with no variants resolves to `[]` (it never throws). Internally this
runs two searches, `productType:VARIANT parentVariantId:<id>` and
`parentVariantPath:<id>` (space-separated fields are combined with implicit AND,
per Emporix's query-parameter syntax); only one of them finds anything for a
given product. The `parentVariantPath` search returning every level was checked
against a live tenant on 2026-10-21.

## Localized writes

A localized field such as `name` or `description` is sent either as a plain
string or as a map of translations. The `Content-Language` request header tells
Emporix which of the two the body contains:

| `Content-Language` | Localized fields are | Example |
| --- | --- | --- |
| not sent (the SDK default) | strings in the tenant's default language | `name: "Chair"` |
| a language code, e.g. `"de"` | strings in that language | `name: "Stuhl"` |
| `"*"` | maps of translations | `name: { de: "Stuhl", en: "Chair" }` |

A map sent without the header fails with a `400`: «localized values must be of
String type when the Content-Language header is not set to all languages».

Set a default on the client, and every request with a body carries it:

```ts
const admin = new EmporixClient({
  tenant: "mytenant",
  credentials: { backend: { clientId, secret } },
  contentLanguage: "*",
});

await admin.products.create(product); // `name: { de: "Stuhl", en: "Chair" }` and friends
```

The product writes (`create`, `update`, `replace`, `bulkCreate`, `bulkUpdate`,
`bulkPatch`) and the category writes (`create`, `update`, `patch`, `bulkCreate`,
`bulkPatch`) override it per call:

```ts
// One plain German string, on a client whose default is "*"
await admin.products.update("p-1", { name: "Stuhl" }, { contentLanguage: "de" });
```

The other writes with localized fields — product templates, price models,
prices and price lists, catalogs, brands, currencies, segments, fees, schemas,
shipping, tax and units, among others — take no options argument and use the
client default. The template and price-model input types only allow maps, so
those writes need `contentLanguage: "*"`. When a single call needs a different
value, build a second client from the same config and hand it the first one's
token provider, which saves it from fetching a token of its own:

```ts
const german = new EmporixClient({
  ...config,
  contentLanguage: "de",
  tokenProvider: admin.tokenProvider,
});
// `name` is the German translation alone, as a plain string
await german.currencies.updateCurrency("CHF", { name: "Schweizer Franken", metadata: { version: 3 } });
```

- The header goes on every request with a body, `POST` searches and cart writes
  included, and never on a `GET`. Set it on the client that does back-office
  writes, not on a storefront client.
- Categories and catalogs always take maps. There the header only narrows the
  languages a payload may contain; without it, every tenant language is allowed.
- Language codes are matched to the tenant's configured languages regardless
  of letter case: with `de-DE` configured,
  `Content-Language: de-de` writes the `de-DE` translation, and an existing
  translation keeps the letter case of its stored key. Inside the maps sent
  with `Content-Language: *`, the keys must match the configured case exactly.
  A malformed code, or one language twice in different case (`de-DE` and
  `de-de`), answers `400`. The spec states this for product and product
  template writes. Not verified against a live tenant.
- Reads are the other half. To get the maps back, read with `Accept-Language: *`
  (`client.setStorefrontContext({ language: "*" })`). A read in one language
  returns plain strings, so an editor built on it never sees the other
  translations.

## Bulk partial update

`bulkPatch` (`PATCH /products/bulk`, added upstream on 2026-11-23) is the bulk
counterpart of `update`: up to 200 partial product documents, each with its
`id`; omitted fields stay as they are.

```ts
const results = await admin.products.bulkPatch([
  { id: "62d65a15088ed94ebf093d7d", code: "SM-X2-2024", metadata: { version: 1 } },
  { id: "62d65a15088ed94ebf093d8d", published: true },
]);
const missing = results.filter((r) => r.code === 404);
```

- It answers `207` with one result per entry at the entry's index and does not
  throw for a failed entry.
- Unlike `bulkUpdate` (`PUT`), it never creates: an unknown `id` is a `404`
  entry.
- Like `update`, it takes a document, not a JSON-Patch op-array. The entry type
  is closed upstream (`additionalProperties: false`) and narrower than
  `ProductPatchInput`.
- Publishing or unpublishing through `published` needs
  `product.product_publish` / `product.product_unpublish` as well.
- It takes the same write options as the other writes (`doIndex`,
  `skipVariantGeneration`, `skipRelatedItemsValidation`, `contentLanguage`).

Not verified against a live tenant yet.

## React

```tsx
import { useVariantChildren } from "@viu/emporix-sdk-react";

function VariantPicker({ parentId }: { parentId: string }) {
  const { data: variants } = useVariantChildren(parentId);
  return <>{variants?.map((v) => <Option key={v.id} variant={v} />)}</>;
}
```

The hook defaults to the anonymous/customer token (override via `options.auth`),
uses a 60s stale time, and its cache key contains `parentVariantId`.
