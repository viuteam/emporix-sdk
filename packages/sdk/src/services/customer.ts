import type { ClientContext } from "../core/context";
import type { AuthContext, AnonymousSession } from "../core/auth";
import { EmporixAuthError } from "../core/errors";
import { requireCustomer } from "../core/require-customer";
import type {
  Customer as GeneratedCustomer,
  Address as GeneratedAddress,
  CustomerSignup,
  CustomerUpdateDto,
  PasswordAuthentication,
  PasswordChangeDto,
  PasswordResetRequestDto,
  PasswordUpdate,
  AddressCreateDto,
  AddressUpdateDto,
  ChangeEmailRequestDto,
  UpdateEmail,
  RefreshToken,
  ValidateTokenResponse,
} from "../generated/customer";

/**
 * Caller-owned customer session. Maps the Emporix `CustomerToken` wire shape to
 * idiomatic names: `access_token` → `customerToken`, `saas_token` →
 * `saasToken`. `saasToken` is a JWT required for the checkout (`saas-token`
 * header). The wire's `*_token` (snake_case) fields are canonical; the
 * camelCase variants are deprecated in the Emporix spec.
 */
export interface CustomerSession {
  customerToken: string;
  /** JWT required for completing checkout (sent as the `saas-token` header). */
  saasToken: string;
  refreshToken: string;
  /** Same session as the anonymous token — preserves the cart across login. */
  sessionId: string | undefined;
  /** Customer access-token lifetime in seconds. */
  expiresIn: number | undefined;
  /** Only set by `socialLogin`: the IdP access token echoed by Emporix. */
  socialAccessToken?: string;
  /** Only set by `socialLogin`: the IdP ID token echoed by Emporix. */
  socialIdToken?: string;
}

/** Customer profile as returned by the Customer service (all generated fields). */
export type Customer = GeneratedCustomer;

/** A customer address as returned by the Customer service (all generated fields). */
export type Address = GeneratedAddress;

/** Generated request bodies (caller sends the exact wire shape). */
export type CustomerSignupInput = CustomerSignup;
export type CustomerUpdateInput = CustomerUpdateDto;
export type PasswordChangeInput = PasswordChangeDto;
export type PasswordResetRequestInput = PasswordResetRequestDto;
export type PasswordResetConfirmInput = PasswordUpdate;
export type AddressCreateInput = AddressCreateDto;
export type AddressUpdateInput = AddressUpdateDto;
export type ChangeEmailInput = ChangeEmailRequestDto;
export type ConfirmEmailChangeInput = UpdateEmail;
export type ResendActivationInput = RefreshToken;
/**
 * Login body: `email`, `password` and, on a tenant whose `customerAccountScope`
 * is `SITE`, the `siteCode` of the account to log in to. A `TENANT`-scope
 * tenant answers `401` when `siteCode` is sent; a `SITE`-scope tenant answers
 * `401` when it is missing.
 */
export type LoginInput = PasswordAuthentication;
/**
 * What `validateToken` reports about a customer token: `scope` is the
 * space-separated scope list, plus `sessionId`, `email`, `legalEntityId`,
 * `siteCode` (the token's site; an empty string for a token without one) and
 * `expires_in`. Every field is optional upstream.
 */
export type CustomerTokenValidation = ValidateTokenResponse;

/** Union of the wire shapes the four session endpoints return. snake_case is
 * canonical; camelCase is the deprecated fallback (vendored spec, design §2). */
interface WireSession {
  access_token?: string;
  saas_token?: string;
  refresh_token?: string;
  session_id?: string;
  expires_in?: string | number;
  accessToken?: string;
  saasToken?: string;
  refreshToken?: string;
  social_access_token?: string;
  social_id_token?: string;
}

/** Wire→facade mapping shared by login/refresh/socialLogin/exchangeToken.
 * Throws instead of fabricating an empty session: `customerToken: ""` would
 * read as authenticated downstream and 401-loop every subsequent call. */
function toSession(
  endpoint: string,
  wire: WireSession,
  opts: { carrySaasToken?: string } = {},
): CustomerSession {
  const customerToken = wire.access_token ?? wire.accessToken;
  if (!customerToken) {
    throw new EmporixAuthError(`${endpoint}: response missing access_token`, undefined, wire);
  }
  return {
    customerToken,
    saasToken: wire.saas_token ?? wire.saasToken ?? opts.carrySaasToken ?? "",
    refreshToken: wire.refresh_token ?? wire.refreshToken ?? "",
    sessionId: wire.session_id,
    expiresIn: wire.expires_in != null ? Number(wire.expires_in) : undefined,
    ...(wire.social_access_token ? { socialAccessToken: wire.social_access_token } : {}),
    ...(wire.social_id_token ? { socialIdToken: wire.social_id_token } : {}),
  };
}

/** Customer signup, session, profile and addresses. */
export class CustomerService {
  static readonly channel = "customer" as const;
  constructor(private readonly ctx: ClientContext) {}

  /** Obtains an anonymous storefront session (accessToken + sessionId + refreshToken). */
  async anonymous(): Promise<AnonymousSession> {
    return this.ctx.tokenProvider.getAnonymousToken();
  }

  /**
   * Registers a customer. Default auth: anonymous.
   *
   * A value for a mixin property marked `readOnly` in its mixin schema, in
   * `customerDetails.mixins` or `customerAddress.mixins`, rejects the whole
   * sign-up and no account is created. The spec does not name the status code.
   */
  async signup(
    input: CustomerSignupInput,
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<Customer> {
    return this.ctx.http.request<Customer>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/signup`,
      auth,
      body: input,
    });
  }

  /**
   * Logs a customer in. Threads the anonymous token so the session (and its
   * cart) survives — losing it silently creates a new session per Emporix docs.
   * Wire `accessToken` is mapped to `customerToken`.
   *
   * Site-scoped accounts (`customerAccountScope: SITE`): pass `siteCode` to
   * select the account of that email address on that site; the returned
   * customer token then carries the site. See {@link LoginInput}.
   *
   * Errors: wrong credentials answer `401` (`EmporixAuthError`) with the same
   * body whether the email is unknown, the password is wrong, the account has
   * no password or it is temporarily locked after too many failed attempts —
   * so a `401` never tells you whether an account exists. A correct password
   * for an inactive or on-hold customer answers `403` (`EmporixForbiddenError`);
   * treat that as "account unavailable", not as "wrong password".
   *
   * Lockout trap: with the default anonymous auth the SDK reads a `401` as a
   * stale SDK-managed token, re-authenticates and replays the login once, so
   * one wrong password counts as two failed attempts toward Emporix's
   * temporary lock. Passing `opts.anonymousToken` makes the token caller-owned
   * and the login is sent exactly once.
   */
  async login(
    creds: LoginInput,
    opts: { anonymousToken?: string } = {},
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<CustomerSession> {
    const effective: AuthContext = opts.anonymousToken
      ? { kind: "raw", token: opts.anonymousToken }
      : auth;
    const wire = await this.ctx.http.request<WireSession>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/login`,
      auth: effective,
      body: creds,
    });
    return toSession("login", wire);
  }

  /**
   * Refreshes an authenticated customer session via its refresh token,
   * preserving the same `sessionId`. Calls
   * `GET /customer/{tenant}/refreshauthtoken?refreshToken=…`, which **must be
   * authorized with an anonymous token** (default auth: anonymous) — not the
   * expired customer token. The refresh response does **not** include a
   * `saas_token`; pass the original `saasToken` to carry it forward (it has
   * its own, independent lifetime).
   */
  async refresh(
    input: { refreshToken: string; saasToken?: string; legalEntityId?: string },
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<CustomerSession> {
    const query: Record<string, string> = { refreshToken: input.refreshToken };
    if (input.legalEntityId) query.legalEntityId = input.legalEntityId;
    const wire = await this.ctx.http.request<WireSession>({
      method: "GET",
      path: `/customer/${this.ctx.tenant}/refreshauthtoken`,
      query,
      auth,
    });
    // Refresh does not return a saas_token — carry the original forward.
    return toSession(
      "refresh",
      wire,
      input.saasToken !== undefined ? { carrySaasToken: input.saasToken } : {},
    );
  }

  /**
   * Logs the customer out server-side: `GET /customer/{tenant}/logout?
   * accessToken=…` authorized with the customer token. Invalidates the
   * access token (204 No Content). Requires customer/raw auth — the token is
   * sent both as the bearer and the `accessToken` query param (per Emporix).
   */
  async logout(auth?: AuthContext): Promise<void> {
    const ctx = requireCustomer(auth);
    const token = (ctx as { token: string }).token;
    await this.ctx.http.request<void>({
      method: "GET",
      path: `/customer/${this.ctx.tenant}/logout`,
      query: { accessToken: token },
      auth: ctx,
    });
  }

  /**
   * Authorization-Code SSO: exchanges the IdP `code` for an Emporix customer
   * session via `POST /customer/{tenant}/socialLogin`. The browser performs
   * the IdP redirect itself; the SDK only does this Emporix exchange.
   * Default auth: anonymous (Emporix requires an anonymous Bearer). The
   * response has no `session_id` and returns `expires_in` as a string —
   * normalized to a number here.
   *
   * `siteCode` (only for `customerAccountScope: SITE`) names the site of the
   * customer account when the selected `socialLogin` configuration entry has
   * no `site_code`, and overrides it when it has one. A `TENANT`-scope tenant
   * answers `400` when it is sent.
   */
  async socialLogin(
    input: {
      code: string;
      redirectUri: string;
      codeVerifier?: string;
      sessionId?: string;
      siteCode?: string;
    },
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<CustomerSession> {
    const query: Record<string, string> = {
      code: input.code,
      redirect_uri: input.redirectUri,
    };
    if (input.codeVerifier) query.code_verifier = input.codeVerifier;
    if (input.siteCode !== undefined) query.siteCode = input.siteCode;
    const wire = await this.ctx.http.request<WireSession>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/socialLogin`,
      query,
      auth,
      ...(input.sessionId ? { headers: { "session-id": input.sessionId } } : {}),
    });
    return toSession("socialLogin", wire);
  }

  /**
   * RFC 8693 token exchange: exchanges an external IdP JWT for an Emporix
   * customer session via `POST /customer/{tenant}/exchangeauthtoken`.
   * Emporix uses a proprietary query-param wire (not the RFC form body).
   * Default auth: anonymous. `config` selects a site-specific IdP config
   * (multi-site); omit for the tenant default. Returns `session_id` and a
   * fresh `saas_token`; `expires_in` is an integer (normalized anyway).
   *
   * `siteCode` (only for `customerAccountScope: SITE`) names the site of the
   * customer account when the selected `tokenExchange` entry has no
   * `site_code`, and overrides it when it has one. Without a site from either
   * source, or with an unknown one, Emporix answers `400`; so does a
   * `TENANT`-scope tenant when `siteCode` is sent.
   *
   * A config entry with `jwks_uri` verifies the subject token against the
   * IdP's current signing keys, loaded (and cached) from that address. When
   * they cannot be loaded, Emporix answers with a gateway error, surfaced as
   * `EmporixServerError` (status `502`) with `body.error ===
   * "token_exchange_keys_unavailable"`. The request is a `POST`, so the SDK
   * does not retry it. A token signed with a freshly rotated key can be
   * rejected until the key cache expires.
   */
  async exchangeToken(
    input: { subjectToken: string; config?: string; siteCode?: string },
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<CustomerSession> {
    const query: Record<string, string> = { subjectAccessToken: input.subjectToken };
    if (input.config) query.config = input.config;
    if (input.siteCode !== undefined) query.siteCode = input.siteCode;
    const wire = await this.ctx.http.request<WireSession>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/exchangeauthtoken`,
      query,
      auth,
    });
    return toSession("exchangeToken", wire);
  }

  /** Returns the authenticated customer. Requires customer/raw auth. */
  async me(auth?: AuthContext): Promise<Customer> {
    return this.ctx.http.request<Customer>({
      method: "GET",
      path: `/customer/${this.ctx.tenant}/me`,
      auth: requireCustomer(auth),
    });
  }

  /**
   * Validates a customer token and returns what the tenant knows about it —
   * `scope`, `sessionId`, `email`, `legalEntityId`, `siteCode`, `expires_in`
   * (`GET /validateauthtoken`). Requires customer/raw auth.
   *
   * An invalid or expired token answers `401`, which surfaces as
   * {@link EmporixAuthError} rather than a falsy result: this is a check, not a
   * predicate. Reach for it when you hold a token from elsewhere — an SSO
   * exchange, a Managed Dashboard host — and need its scopes before deciding
   * what to render, instead of discovering them from a failed call.
   */
  async validateToken(auth?: AuthContext): Promise<CustomerTokenValidation> {
    return this.ctx.http.request<CustomerTokenValidation>({
      method: "GET",
      path: `/customer/${this.ctx.tenant}/validateauthtoken`,
      auth: requireCustomer(auth),
    });
  }

  /**
   * Updates the authenticated customer. Requires customer/raw auth.
   *
   * The whole update is rejected when it sets or changes a mixin property
   * marked `readOnly` in its mixin schema, or removes `contactEmail` once it is
   * set (changing it to another address is allowed). Sending a read-only
   * property with its stored value is accepted, so the profile as retrieved
   * can be sent back. The spec documents these rules on `PATCH /me`; this
   * method sends `PUT`, which the API accepts alike.
   */
  async update(patch: CustomerUpdateInput, auth?: AuthContext): Promise<Customer> {
    return this.ctx.http.request<Customer>({
      method: "PUT",
      path: `/customer/${this.ctx.tenant}/me`,
      auth: requireCustomer(auth),
      body: patch,
    });
  }

  /**
   * Changes the password. Requires customer/raw auth.
   *
   * A wrong current password and a temporarily locked account answer `401`
   * (`EmporixAuthError`) — the same status as an expired token. With a
   * customer-token refresher registered (`client.setCustomerTokenRefresher`,
   * or React's `autoRefreshCustomerToken`), the SDK therefore refreshes the
   * token and replays the request once, so a wrong current password counts
   * twice toward the lock.
   */
  async changePassword(input: PasswordChangeInput, auth?: AuthContext): Promise<void> {
    await this.ctx.http.request<void>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/password/change`,
      auth: requireCustomer(auth),
      body: input,
    });
  }

  /**
   * Requests a password reset email. Default auth: anonymous.
   *
   * Resolves on `204` even when the email has no account or the customer is
   * inactive (no email is sent then), so success does not prove an account
   * exists. Emporix no longer answers `404` here; do not branch on
   * `EmporixNotFoundError`.
   */
  async requestPasswordReset(
    input: PasswordResetRequestInput,
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<void> {
    await this.ctx.http.request<void>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/password/reset`,
      auth,
      body: input,
    });
  }

  /** Confirms a password reset. Default auth: anonymous. */
  async confirmPasswordReset(
    input: PasswordResetConfirmInput,
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<void> {
    await this.ctx.http.request<void>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/password/reset/update`,
      auth,
      body: input,
    });
  }

  /**
   * Completes double opt-in signup with the emailed token, creating the account
   * and returning a logged-in {@link CustomerSession}. Default auth: anonymous.
   */
  async confirmSignup(
    token: string,
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<CustomerSession> {
    const wire = await this.ctx.http.request<WireSession>({
      method: "GET",
      path: `/customer/${this.ctx.tenant}/signup/optin/${encodeURIComponent(token)}`,
      auth,
    });
    return toSession("confirmSignup", wire);
  }

  /** Resends the double opt-in activation link. Default auth: anonymous. */
  async resendActivation(
    input: ResendActivationInput,
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<void> {
    await this.ctx.http.request<void>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/signup/optin/refresh_token`,
      auth,
      body: input,
    });
  }

  /** Requests a login-email change (emails a confirmation token). Requires customer/raw auth. */
  async changeEmail(input: ChangeEmailInput, auth?: AuthContext): Promise<void> {
    await this.ctx.http.request<void>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/me/accounts/internal/email/change`,
      auth: requireCustomer(auth),
      body: input,
    });
  }

  /** Confirms a login-email change with the emailed token. Default auth: anonymous. */
  async confirmEmailChange(
    input: ConfirmEmailChangeInput,
    auth: AuthContext = { kind: "anonymous" },
  ): Promise<void> {
    await this.ctx.http.request<void>({
      method: "POST",
      path: `/customer/${this.ctx.tenant}/me/accounts/internal/email/change/confirm`,
      auth,
      body: input,
    });
  }

  /**
   * Address sub-resource. All operations require customer/raw auth.
   *
   * `add` and `update` are rejected when they set or change a mixin property
   * marked `readOnly` in its mixin schema; `update` accepts such a property
   * with its stored value, so the address as retrieved can be sent back.
   */
  readonly addresses = {
    list: async (auth?: AuthContext): Promise<Address[]> =>
      this.ctx.http.request<Address[]>({
        method: "GET",
        path: `/customer/${this.ctx.tenant}/me/addresses`,
        auth: requireCustomer(auth),
      }),
    add: async (address: AddressCreateInput, auth?: AuthContext): Promise<Address> =>
      this.ctx.http.request<Address>({
        method: "POST",
        path: `/customer/${this.ctx.tenant}/me/addresses`,
        auth: requireCustomer(auth),
        body: address,
      }),
    update: async (id: string, patch: AddressUpdateInput, auth?: AuthContext): Promise<Address> =>
      this.ctx.http.request<Address>({
        method: "PUT",
        path: `/customer/${this.ctx.tenant}/me/addresses/${id}`,
        auth: requireCustomer(auth),
        body: patch,
      }),
    remove: async (id: string, auth?: AuthContext): Promise<void> =>
      this.ctx.http.request<void>({
        method: "DELETE",
        path: `/customer/${this.ctx.tenant}/me/addresses/${id}`,
        auth: requireCustomer(auth),
      }),
    get: async (id: string, auth?: AuthContext): Promise<Address> =>
      this.ctx.http.request<Address>({
        method: "GET",
        path: `/customer/${this.ctx.tenant}/me/addresses/${id}`,
        auth: requireCustomer(auth),
      }),
    addTags: async (id: string, tags: string[], auth?: AuthContext): Promise<void> => {
      await this.ctx.http.request<void>({
        method: "POST",
        path: `/customer/${this.ctx.tenant}/me/addresses/${id}/tags`,
        query: { tags: tags.join(",") },
        auth: requireCustomer(auth),
      });
    },
    removeTags: async (id: string, tags: string[], auth?: AuthContext): Promise<void> => {
      await this.ctx.http.request<void>({
        method: "DELETE",
        path: `/customer/${this.ctx.tenant}/me/addresses/${id}/tags`,
        query: { tags: tags.join(",") },
        auth: requireCustomer(auth),
      });
    },
  };
}
