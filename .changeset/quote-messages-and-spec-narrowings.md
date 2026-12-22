---
"@viu/emporix-sdk": patch
---

docs(sdk): document quote messages and the type narrowings of the 2026-12-21 spec sync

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
