---
"@viu/emporix-sdk": minor
---

feat(sdk): document custom instance restrictions and the new login status codes

Adds the `IamCustomInstanceRestriction` and `IamCustomInstanceRestrictionCondition` type aliases for the new `customInstanceRestrictions` field on IAM groups, which limits which custom instances a group's members can view and manage. JSDoc on `iam.groups.create`/`update` covers the update semantics (`null` keeps, `[]` clears), the `b2b.legalEntityId` conflict and the new `409`.

Documents what the 2026-12-30 Emporix specs changed on existing calls: restricted users get `403`/`404`/`503` from the Schema Service and filtered results from the Search Service (service tokens, the SDK default, are not restricted), and restricted fields become case-insensitive in search for every user. `customers.login` now answers `401` for a locked account and an account without a password, `403` only for an inactive or on-hold customer with the correct password, and `requestPasswordReset` resolves even for an unknown email.

`customers.login` with the default anonymous auth replays a `401` once, so a wrong password counts twice toward Emporix's temporary account lock. Pass `opts.anonymousToken` to send it exactly once. This behaviour is documented and pinned by a test, not changed.
