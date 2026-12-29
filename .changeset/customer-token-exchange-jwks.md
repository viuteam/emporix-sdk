---
"@viu/emporix-sdk": patch
---

docs(sdk): document the token-exchange 502 for jwks_uri config entries

`customers.exchangeToken` can now fail with `502` when the selected `tokenExchange` config entry uses `jwks_uri` and Emporix cannot load the identity provider's signing keys. The SDK surfaces it as `EmporixServerError` with `body.error === "token_exchange_keys_unavailable"` and does not retry it. The JSDoc and `docs/auth.md` describe the error and the signing-key cache, so a token signed with a freshly rotated key can be rejected until the cache expires. No API surface changed.
