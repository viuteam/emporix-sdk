---
"@viu/emporix-sdk": minor
---

feat(customer): support site-scoped customer accounts in login, sso and the current cart

Emporix tenants can now set `customerAccountScope` to `SITE`: one email address
can have a separate account on each site, and the auth calls must name the site.

- `customers.login` takes the new `LoginInput` type (the generated
  `PasswordAuthentication`), so it accepts `siteCode`. Existing
  `{ email, password }` callers still compile.
- `customers.socialLogin` and `customers.exchangeToken` take an optional
  `siteCode`, sent as a query parameter only when set.
- `carts.getCurrent` no longer requires `siteCode`. When it is omitted, Emporix
  uses the customer's owning site, or the tenant's default site.
- `siteCode` on signup, activation resend, customer profiles and token
  validation, and `site` on password reset, are available through the
  generated types.

JSDoc and `docs/auth.md` describe the new site checks: cart, checkout and
customer order reads answer `403` for a cart or order on another site than the
customer token.
