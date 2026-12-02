---
"@viu/emporix-sdk": patch
---

docs(sdk): document the indexing provider rules from the 2026-12-02 spec sync

`IndexingService` JSDoc and `docs/indexing.md` now describe the new upstream
behaviour: provider names are case sensitive and an unknown one is answered with
`400` instead of `404`; `createConfiguration` and `updateConfiguration` fail with
`409` while another provider is active; `updateConfiguration` ignores a
`provider` in the body. `IndexPublicConfig` no longer carries `active` — read it
from `IndexConfig` via `listConfigurations()`. The `docs/indexing.md` examples
used the lowercase `"algolia"`, which the API rejects; they now use `"ALGOLIA"`.
