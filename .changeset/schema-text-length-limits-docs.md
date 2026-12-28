---
"@viu/emporix-sdk": patch
---

docs(sdk): document schema text length limits and ai requiredScopes matching of the 2026-12-24 sync

Schema attributes of type `TEXT` (and lists of text via `arrayType`) accept
`minLength` and `maxLength`; the fields arrive through the generated types.
The JSDoc on `schemas.updateSchema` now explains that an entity keeps being
validated against the schema version its `metadata.mixins` URL names, so a
changed limit applies only once that URL moves to the new version. The AI
docs describe the clarified `requiredScopes` matching: `employee` does not
match a service token, use `integration` for that.
