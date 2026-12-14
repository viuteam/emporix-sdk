---
"@viu/emporix-sdk": patch
---

docs(sdk): document the 2026-12-11 import-service and ai-service changes

`client.imports.triggerRun` and `retryRun` can now reject with a `429` once the tenant has used up its monthly import limit (`maxEntitiesPerMonth`); the SDK surfaces it once instead of retrying, and `getLicense()` reports the month's usage in `monthlyUsage` and whether the Import Service is `enabled`. The JSDoc no longer claims there is no `429`, documents the new `MISSING_REFERENCE` diagnostic kind and the `waiting` counter, and lists JSON next to CSV and XML for `uploadStreamFile`. The AI docs describe the new per-provider allowlist for `llmConfig.additionalParams`, which answers `400` for any other top-level key.
