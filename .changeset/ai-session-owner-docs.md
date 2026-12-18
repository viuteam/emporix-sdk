---
"@viu/emporix-sdk": patch
---

docs(sdk): document ai session ownership and bcrypt legacy hashes from the 2026-12-17 spec sync

Emporix now binds an agent chat session to the caller that first sent its
`session-id`: a later `chat`, `chatAsync`, `chatStream`, `uploadAttachment` or
`reuseAttachment` call from another customer, employee or anonymous session
answers `403`. Because these methods default to the service token, pass the
shopper's auth context on every call of a shopper's session. The JSDoc and
`docs/ai.md` explain who may continue a session; `AgentSessionLog` entries
carry a new `owner` field, and `ModifiedBy.type` gains `ANONYMOUS`.
`AdminCustomerLegacyAuth.algorithm` accepts `"bcrypt"` next to
`"hybris-sha512-uid-salt"` for `customerAdmin.importCustomers`.
