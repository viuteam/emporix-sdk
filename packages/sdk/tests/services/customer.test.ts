import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { CustomerService } from "../../src/services/customer";
import { HttpClient } from "../../src/core/http";
import { DefaultTokenProvider } from "../../src/core/auth";
import { LevelResolver } from "../../src/core/logger";
import { MemoryLogger } from "../helpers/memory-logger";
import { EmporixAuthError, EmporixForbiddenError, EmporixServerError } from "../../src/core/errors";

const SESSION = "sess-1";
const server = setupServer(
  http.get("https://api.emporix.io/customerlogin/auth/anonymous/login", () =>
    HttpResponse.json({
      access_token: "anon-tok", token_type: "Bearer", expires_in: 3599,
      refresh_token: "anon-rt", sessionId: SESSION, scope: "tenant=acme",
    }),
  ),
  http.post("https://api.emporix.io/customer/acme/login", async ({ request }) => {
    expect(request.headers.get("authorization")).toBe("Bearer anon-tok");
    const body = (await request.json()) as { email: string };
    expect(body.email).toBe("a@b.co");
    // Real Emporix response is snake_case (camelCase fields are deprecated).
    return HttpResponse.json({
      access_token: "cust-tok",
      saas_token: "saas-tok",
      refresh_token: "cust-rt",
      expires_in: 2591999,
      token_type: "Bearer",
      session_id: "sess-1",
      initialPassword: false,
    });
  }),
  http.get("https://api.emporix.io/customer/acme/me", ({ request }) => {
    expect(request.headers.get("authorization")).toBe("Bearer cust-tok");
    return HttpResponse.json({
      id: "c1",
      contactEmail: "a@b.co",
      firstName: "A",
      preferredLanguage: "en",
    });
  }),
  http.get("https://api.emporix.io/customer/acme/me/addresses", () =>
    HttpResponse.json([{ id: "ad1", city: "Berlin" }]),
  ),
);
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function svc(maxAttempts = 1) {
  const cfg = {
    tenant: "acme",
    host: "https://api.emporix.io",
    credentials: { backend: { clientId: "b", secret: "s" }, storefront: { clientId: "sf" } },
    cache: { expirationBufferSeconds: 60, maxLifetimeSeconds: 3600 },
  } as never;
  const tokenProvider = new DefaultTokenProvider(cfg);
  const logger = new MemoryLogger(new LevelResolver({ level: "silent" }), { service: "customer" });
  const httpClient = new HttpClient({
    host: "https://api.emporix.io",
    provider: tokenProvider,
    logger,
    retry: { maxAttempts },
    timeouts: { connectMs: 1000, readMs: 1000 },
    sleep: () => Promise.resolve(),
  });
  return new CustomerService({ tenant: "acme", http: httpClient, tokenProvider, logger });
}

describe("CustomerService", () => {
  it("anonymous() returns the full session including sessionId", async () => {
    const s = await svc().anonymous();
    expect(s.accessToken).toBe("anon-tok");
    expect(s.sessionId).toBe(SESSION);
    expect(s.refreshToken).toBe("anon-rt");
  });

  it("login() maps the snake_case wire response and exposes saasToken/sessionId", async () => {
    const r = await svc().login({ email: "a@b.co", password: "p" });
    expect(r.customerToken).toBe("cust-tok");
    expect(r.saasToken).toBe("saas-tok"); // required for checkout (saas-token header)
    expect(r.refreshToken).toBe("cust-rt");
    expect(r.sessionId).toBe("sess-1");
  });

  it("login() falls back to deprecated camelCase fields when that's all that's returned", async () => {
    server.use(
      http.post("https://api.emporix.io/customer/acme/login", () =>
        HttpResponse.json({ accessToken: "c2", saasToken: "s2", refreshToken: "r2" }),
      ),
    );
    const r = await svc().login({ email: "a@b.co", password: "p" });
    expect(r.customerToken).toBe("c2");
    expect(r.saasToken).toBe("s2");
    expect(r.refreshToken).toBe("r2");
    expect(r.sessionId).toBeUndefined();
  });

  it("me() requires a customer/raw context", async () => {
    const s = svc();
    await expect(s.me()).rejects.toBeInstanceOf(EmporixAuthError);
    const me = await s.me({ kind: "customer", token: "cust-tok" });
    expect(me.contactEmail).toBe("a@b.co");
    // Field the old hand-rolled Customer interface dropped — now typed.
    expect(me.preferredLanguage).toBe("en");
  });

  it("addresses.list() requires a customer/raw context and returns typed rows", async () => {
    const s = svc();
    await expect(s.addresses.list()).rejects.toBeInstanceOf(EmporixAuthError);
    const rows = await s.addresses.list({ kind: "customer", token: "cust-tok" });
    expect(rows[0]?.city).toBe("Berlin");
  });

  it("logout() requires customer/raw and GETs /logout?accessToken with the customer bearer", async () => {
    let seen: { auth: string | null; accessToken: string | null } | null = null;
    server.use(
      http.get("https://api.emporix.io/customer/acme/logout", ({ request }) => {
        seen = {
          auth: request.headers.get("authorization"),
          accessToken: new URL(request.url).searchParams.get("accessToken"),
        };
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const s = svc();
    await expect(s.logout()).rejects.toBeInstanceOf(EmporixAuthError);
    await expect(
      s.logout({ kind: "customer", token: "cust-tok" }),
    ).resolves.toBeUndefined();
    expect(seen).toEqual({ auth: "Bearer cust-tok", accessToken: "cust-tok" });
  });

  it("refresh() sends the refreshToken query with an anonymous token, maps snake_case, carries saasToken", async () => {
    server.use(
      http.get("https://api.emporix.io/customer/acme/refreshauthtoken", ({ request }) => {
        expect(request.headers.get("authorization")).toBe("Bearer anon-tok");
        const u = new URL(request.url);
        expect(u.searchParams.get("refreshToken")).toBe("cust-rt");
        expect(u.searchParams.get("legalEntityId")).toBe("le-1");
        return HttpResponse.json({
          access_token: "cust-tok-2",
          refresh_token: "cust-rt-2",
          refresh_token_expires_in: 2591999,
          expires_in: 3600,
          token_type: "Bearer",
          session_id: "sess-1",
        });
      }),
    );
    const r = await svc().refresh({
      refreshToken: "cust-rt",
      saasToken: "saas-tok",
      legalEntityId: "le-1",
    });
    expect(r.customerToken).toBe("cust-tok-2");
    expect(r.refreshToken).toBe("cust-rt-2");
    expect(r.sessionId).toBe("sess-1");
    expect(r.expiresIn).toBe(3600);
    // The refresh endpoint does NOT return a saas_token — it is carried over.
    expect(r.saasToken).toBe("saas-tok");
  });

  it("socialLogin() exchanges the code with an anonymous token, maps snake_case + social tokens, normalizes string expires_in", async () => {
    let seen: { auth: string | null; url: string; sessionHeader: string | null } | null = null;
    server.use(
      http.post("https://api.emporix.io/customer/acme/socialLogin", ({ request }) => {
        seen = {
          auth: request.headers.get("authorization"),
          url: request.url,
          sessionHeader: request.headers.get("session-id"),
        };
        return HttpResponse.json({
          social_access_token: "idp-at",
          social_id_token: "idp-it",
          access_token: "cust-tok",
          saas_token: "saas-tok",
          refresh_token: "cust-rt",
          refresh_token_expires_in: "86399",
          token_type: "Bearer",
          expires_in: "14399",
          scope: "tenant=acme",
        });
      }),
    );
    const r = await svc().socialLogin({
      code: "auth-code",
      redirectUri: "https://shop/cb",
      codeVerifier: "verif",
      sessionId: "sess-1",
    });
    const u = new URL(seen!.url);
    expect(seen!.auth).toBe("Bearer anon-tok");
    expect(seen!.sessionHeader).toBe("sess-1");
    expect(u.searchParams.get("code")).toBe("auth-code");
    expect(u.searchParams.get("redirect_uri")).toBe("https://shop/cb");
    expect(u.searchParams.get("code_verifier")).toBe("verif");
    expect(r.customerToken).toBe("cust-tok");
    expect(r.saasToken).toBe("saas-tok");
    expect(r.refreshToken).toBe("cust-rt");
    expect(r.socialAccessToken).toBe("idp-at");
    expect(r.socialIdToken).toBe("idp-it");
    expect(r.expiresIn).toBe(14399); // string "14399" → number
    expect(r.sessionId).toBeUndefined(); // socialLogin response has no session_id
  });

  it("socialLogin() omits code_verifier and the session-id header when not provided", async () => {
    let seen: { url: string; sessionHeader: string | null } | null = null;
    server.use(
      http.post("https://api.emporix.io/customer/acme/socialLogin", ({ request }) => {
        seen = { url: request.url, sessionHeader: request.headers.get("session-id") };
        return HttpResponse.json({ access_token: "c", saas_token: "s", refresh_token: "r" });
      }),
    );
    await svc().socialLogin({ code: "c1", redirectUri: "https://shop/cb" });
    const u = new URL(seen!.url);
    expect(u.searchParams.has("code_verifier")).toBe(false);
    expect(u.searchParams.has("siteCode")).toBe(false);
    expect(seen!.sessionHeader).toBeNull();
  });

  it("socialLogin() forwards siteCode as a query param for site-scoped accounts", async () => {
    let url = "";
    server.use(
      http.post("https://api.emporix.io/customer/acme/socialLogin", ({ request }) => {
        url = request.url;
        return HttpResponse.json({ access_token: "c", saas_token: "s", refresh_token: "r" });
      }),
    );
    await svc().socialLogin({ code: "c1", redirectUri: "https://shop/cb", siteCode: "dealer_a" });
    expect(new URL(url).searchParams.get("siteCode")).toBe("dealer_a");
  });

  it("login() sends siteCode in the body for site-scoped accounts, and leaves it out otherwise", async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      http.post("https://api.emporix.io/customer/acme/login", async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json({ access_token: "c", saas_token: "s", refresh_token: "r" });
      }),
    );
    await svc().login({ email: "a@b.co", password: "p", siteCode: "dealer_a" });
    await svc().login({ email: "a@b.co", password: "p" });
    expect(bodies[0]).toEqual({ email: "a@b.co", password: "p", siteCode: "dealer_a" });
    expect(bodies[1]).not.toHaveProperty("siteCode");
  });

  it("exchangeToken() posts subjectAccessToken + config with an anonymous token, maps snake_case, integer expires_in", async () => {
    let seen: { auth: string | null; url: string } | null = null;
    server.use(
      http.post("https://api.emporix.io/customer/acme/exchangeauthtoken", ({ request }) => {
        seen = { auth: request.headers.get("authorization"), url: request.url };
        return HttpResponse.json({
          subject_access_token: "idp-jwt",
          access_token: "cust-tok",
          saas_token: "saas-tok",
          refresh_token: "cust-rt",
          refresh_token_expires_in: 86399,
          token_type: "Bearer",
          expires_in: 14399,
          scope: "tenant=acme",
          session_id: "sess-9",
        });
      }),
    );
    const r = await svc().exchangeToken({ subjectToken: "idp-jwt", config: "Site_DE" });
    const u = new URL(seen!.url);
    expect(seen!.auth).toBe("Bearer anon-tok");
    expect(u.searchParams.get("subjectAccessToken")).toBe("idp-jwt");
    expect(u.searchParams.get("config")).toBe("Site_DE");
    expect(r.customerToken).toBe("cust-tok");
    expect(r.saasToken).toBe("saas-tok");
    expect(r.refreshToken).toBe("cust-rt");
    expect(r.sessionId).toBe("sess-9");
    expect(r.expiresIn).toBe(14399); // integer passes through Number() unchanged
    expect(r.socialAccessToken).toBeUndefined();
  });

  it("exchangeToken() omits config when not provided", async () => {
    let url = "";
    server.use(
      http.post("https://api.emporix.io/customer/acme/exchangeauthtoken", ({ request }) => {
        url = request.url;
        return HttpResponse.json({ access_token: "c", saas_token: "s", refresh_token: "r" });
      }),
    );
    await svc().exchangeToken({ subjectToken: "jwt" });
    expect(new URL(url).searchParams.has("config")).toBe(false);
    expect(new URL(url).searchParams.has("siteCode")).toBe(false);
  });

  it("exchangeToken() forwards siteCode as a query param for site-scoped accounts", async () => {
    let url = "";
    server.use(
      http.post("https://api.emporix.io/customer/acme/exchangeauthtoken", ({ request }) => {
        url = request.url;
        return HttpResponse.json({ access_token: "c", saas_token: "s", refresh_token: "r" });
      }),
    );
    await svc().exchangeToken({ subjectToken: "jwt", config: "multi", siteCode: "dealer_a" });
    const u = new URL(url);
    expect(u.searchParams.get("siteCode")).toBe("dealer_a");
    expect(u.searchParams.get("config")).toBe("multi");
  });

  it("exchangeToken() surfaces the jwks_uri 502 as EmporixServerError and does not retry the POST", async () => {
    let calls = 0;
    server.use(
      http.post("https://api.emporix.io/customer/acme/exchangeauthtoken", () => {
        calls += 1;
        return HttpResponse.json(
          {
            error: "token_exchange_keys_unavailable",
            message: "The signing keys of the identity provider could not be loaded.",
          },
          { status: 502 },
        );
      }),
    );
    const err = await svc(3).exchangeToken({ subjectToken: "jwt", config: "jwks" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EmporixServerError);
    expect((err as EmporixServerError).status).toBe(502);
    expect((err as EmporixServerError).body).toMatchObject({ error: "token_exchange_keys_unavailable" });
    expect(calls).toBe(1);
  });

  it("login() rejects a 200 with no access token instead of fabricating an empty session", async () => {
    server.use(
      http.post("https://api.emporix.io/customer/acme/login", () =>
        HttpResponse.json({ token_type: "Bearer" }),
      ),
    );
    await expect(svc().login({ email: "a@b.co", password: "p" })).rejects.toBeInstanceOf(
      EmporixAuthError,
    );
  });

  it("login() surfaces an inactive or on-hold customer's 403 as EmporixForbiddenError, not EmporixAuthError", async () => {
    let hits = 0;
    server.use(
      http.post("https://api.emporix.io/customer/acme/login", () => {
        hits += 1;
        return HttpResponse.json({ code: 403, status: "Forbidden" }, { status: 403 });
      }),
    );
    const err = await svc()
      .login({ email: "a@b.co", password: "p" })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EmporixForbiddenError);
    expect(err).not.toBeInstanceOf(EmporixAuthError);
    expect(hits).toBe(1);
  });

  // Pins a trap the 2026-12-30 spec made visible: Emporix locks an account
  // after too many failed logins, and a locked account now answers 401 (it
  // used to be 403). With the default anonymous auth a 401 is
  // treated as a stale SDK-managed token, so the SDK re-auths and replays the
  // login — one wrong password counts twice. An explicit `anonymousToken` is
  // caller-owned (`raw`) and is not replayed.
  it("login() replays a wrong-password 401 once with default auth, but not with an explicit anonymousToken", async () => {
    let hits = 0;
    server.use(
      http.get("https://api.emporix.io/customerlogin/auth/anonymous/refresh", () =>
        HttpResponse.json({
          access_token: "anon-tok-2", token_type: "Bearer", expires_in: 3599,
          refresh_token: "anon-rt", sessionId: SESSION,
        }),
      ),
      http.post("https://api.emporix.io/customer/acme/login", () => {
        hits += 1;
        return HttpResponse.json({ code: 401, status: "Unauthorized" }, { status: 401 });
      }),
    );
    await expect(svc().login({ email: "a@b.co", password: "wrong" })).rejects.toBeInstanceOf(
      EmporixAuthError,
    );
    expect(hits).toBe(2);

    hits = 0;
    await expect(
      svc().login({ email: "a@b.co", password: "wrong" }, { anonymousToken: "anon-tok" }),
    ).rejects.toBeInstanceOf(EmporixAuthError);
    expect(hits).toBe(1);
  });

  it("refresh() rejects a 200 with no access token", async () => {
    server.use(
      http.get("https://api.emporix.io/customer/acme/refreshauthtoken", () =>
        HttpResponse.json({}),
      ),
    );
    await expect(svc().refresh({ refreshToken: "rt" })).rejects.toBeInstanceOf(EmporixAuthError);
  });
});

describe("CustomerService.refresh with legalEntityId", () => {
  it("forwards legalEntityId as a query param", async () => {
    let q: URLSearchParams | null = null;
    server.use(
      http.get("https://api.emporix.io/customer/acme/refreshauthtoken", ({ request }) => {
        q = new URL(request.url).searchParams;
        return HttpResponse.json({ access_token: "new-tok", refresh_token: "new-r" });
      }),
    );
    await svc().refresh({ refreshToken: "old-r", legalEntityId: "le-1" });
    expect((q as URLSearchParams | null)?.get("refreshToken")).toBe("old-r");
    expect((q as URLSearchParams | null)?.get("legalEntityId")).toBe("le-1");
  });

  it("omits legalEntityId when not provided", async () => {
    let q: URLSearchParams | null = null;
    server.use(
      http.get("https://api.emporix.io/customer/acme/refreshauthtoken", ({ request }) => {
        q = new URL(request.url).searchParams;
        return HttpResponse.json({ access_token: "new-tok", refresh_token: "new-r" });
      }),
    );
    await svc().refresh({ refreshToken: "old-r" });
    expect((q as URLSearchParams | null)?.has("legalEntityId")).toBe(false);
  });
});

describe("CustomerService storefront completeness methods", () => {
  it("confirmSignup activates via double opt-in and returns a session", async () => {
    server.use(
      http.get("https://api.emporix.io/customer/acme/signup/optin/Tok123", () =>
        HttpResponse.json({ access_token: "cust", refresh_token: "rt", expires_in: 2591999 }),
      ),
    );
    const s = await svc().confirmSignup("Tok123");
    expect(s.customerToken).toBe("cust");
  });

  it("resendActivation POSTs the email", async () => {
    let body: unknown;
    server.use(
      http.post("https://api.emporix.io/customer/acme/signup/optin/refresh_token", async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 202 });
      }),
    );
    await expect(svc().resendActivation({ email: "a@b.co" })).resolves.toBeUndefined();
    expect(body).toEqual({ email: "a@b.co" });
  });

  it("changeEmail POSTs the change request with the customer bearer", async () => {
    let authz: string | null = null;
    server.use(
      http.post("https://api.emporix.io/customer/acme/me/accounts/internal/email/change", ({ request }) => {
        authz = request.headers.get("authorization");
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(
      svc().changeEmail(
        { email: "a@b.co", password: "p", newEmail: "c@d.co" },
        { kind: "customer", token: "CUST" },
      ),
    ).resolves.toBeUndefined();
    expect(authz).toBe("Bearer CUST");
  });

  it("confirmEmailChange POSTs the token with anonymous auth", async () => {
    let body: unknown;
    server.use(
      http.post("https://api.emporix.io/customer/acme/me/accounts/internal/email/change/confirm", async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(svc().confirmEmailChange({ token: "T" })).resolves.toBeUndefined();
    expect(body).toEqual({ token: "T" });
  });

  it("addresses.get GETs one address", async () => {
    server.use(
      http.get("https://api.emporix.io/customer/acme/me/addresses/ad1", () =>
        HttpResponse.json({ id: "ad1", city: "Berlin" }),
      ),
    );
    const a = await svc().addresses.get("ad1", { kind: "customer", token: "CUST" });
    expect(a.id).toBe("ad1");
  });

  it("addresses.addTags POSTs tags as a comma-separated query", async () => {
    let url = "";
    server.use(
      http.post("https://api.emporix.io/customer/acme/me/addresses/ad1/tags", ({ request }) => {
        url = request.url;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(
      svc().addresses.addTags("ad1", ["BILLING", "SHIPPING"], { kind: "customer", token: "CUST" }),
    ).resolves.toBeUndefined();
    expect(new URL(url).searchParams.get("tags")).toBe("BILLING,SHIPPING");
  });

  it("addresses.removeTags DELETEs with the tags query", async () => {
    let url = "";
    server.use(
      http.delete("https://api.emporix.io/customer/acme/me/addresses/ad1/tags", ({ request }) => {
        url = request.url;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(
      svc().addresses.removeTags("ad1", ["BILLING"], { kind: "customer", token: "CUST" }),
    ).resolves.toBeUndefined();
    expect(new URL(url).searchParams.get("tags")).toBe("BILLING");
  });
});

describe("CustomerService.validateToken", () => {
  const URL_ = "https://api.emporix.io/customer/acme/validateauthtoken";

  it("GETs the validate path with the customer token and returns the details", async () => {
    let seenAuth: string | null = null;
    server.use(
      http.get(URL_, ({ request }) => {
        seenAuth = request.headers.get("authorization");
        return HttpResponse.json({
          token_type: "Bearer",
          expires_in: 2591974,
          scope: "customer.customer_read_own",
          sessionId: "415c340b",
          email: "customer@example.com",
          legalEntityId: "53ac81fd0cce8b26b36f3492",
        });
      }),
    );
    const details = await svc().validateToken({ kind: "customer", token: "CUST" });
    expect(seenAuth).toBe("Bearer CUST");
    expect(details.email).toBe("customer@example.com");
    expect(details.legalEntityId).toBe("53ac81fd0cce8b26b36f3492");
  });

  it("propagates the 401 an invalid token produces", async () => {
    server.use(
      http.get(URL_, () => HttpResponse.json({ status: 401, message: "invalid" }, { status: 401 })),
    );
    await expect(
      svc().validateToken({ kind: "customer", token: "STALE" }),
    ).rejects.toBeInstanceOf(EmporixAuthError);
  });

  it("requires a customer token — an anonymous context is refused before the call", async () => {
    let called = false;
    server.use(
      http.get(URL_, () => {
        called = true;
        return HttpResponse.json({});
      }),
    );
    await expect(svc().validateToken({ kind: "anonymous" })).rejects.toThrow();
    expect(called).toBe(false);
  });
});
