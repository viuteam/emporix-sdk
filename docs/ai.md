# AI Service

Bindings for the Emporix **AI Service** (`/ai-service/{tenant}/…`): text
generation, chat completions, and the full agentic layer — agent CRUD,
synchronous / asynchronous / streaming chat, the agent building blocks (tools,
MCP servers, tokens, OAuth configs), templates, jobs, logs, analytics, models,
commerce events, attachments, and agent export/import.

> **Server-side only.** Every endpoint requires a backend `ai.*` scope, served
> by the **service (clientCredentials) token**. Never construct these calls from
> a browser — the admin token must not be exposed. Use them in Node, Next.js
> route handlers / server actions, or other trusted backends.
>
> **Storefront chat?** A browser chat using the per-user
> `ai.agentexecution_manage_own` scope needs a **token-proxy** that holds the
> service credentials and brokers each `chat` call. For Next there is now a
> starting point: `@viu/emporix-sdk-next/service` for the credentials and
> `createEmporixPublicRoute` in `/session` as the shape to copy. There is still
> no React binding for the AI Service.
>
> The **model is server-fixed** per tenant — there is no `model` parameter.

## Text & completions

```ts
// single-shot text generation (supports maxTokens)
const { result } = await client.ai.generateText({ prompt: "Summarize…", maxTokens: 256 });

// multi-turn chat completion (no maxTokens; role ∈ USER | SYSTEM | ASSISTANT)
const completion = await client.ai.complete({
  messages: [
    { role: "SYSTEM", content: "You are a concise assistant." },
    { role: "USER", content: "What is Emporix?" },
  ],
});
completion.result;
```

## Agents (CRUD)

The read shape (`Agent`, returned by `listAgents` / `getAgent` / mutations) and
the write shape (`AgentInput`, accepted by `upsertAgent`) differ: a response
carries server-set fields (`id`, `type`, `metadata`, …) while an input requires
`triggers`, `llmConfig` and `mcpServers`. Build an `AgentInput` to create or
replace; treat the returned `Agent` as read-only.

```ts
const agents = await client.ai.listAgents();
const agent = await client.ai.getAgent("support-bot");

// create-or-replace (PUT) — pass the write shape
await client.ai.upsertAgent("support-bot", {
  name: { en: "Support bot" },
  triggers: [],
  llmConfig: { /* EmporixLlm | ApiKeyLlmRequest | SelfHostedLlmRequest */ },
  mcpServers: [],
});

// PATCH uses the UPPERCASE op enum (ADD | REMOVE | REPLACE), NOT lowercase JSON-Patch
await client.ai.patchAgent("support-bot", [{ op: "REPLACE", path: "/name", value: "Helpdesk" }]);

const found = await client.ai.searchAgents({ q: "support" });

// force is required if the agent is still referenced elsewhere
await client.ai.deleteAgent("support-bot", undefined, { force: true });
```

### `llmConfig.additionalParams` is checked per provider

Since the spec vendored on 2026-12-11, the service checks the **top-level** keys
of `llmConfig.additionalParams` against a per-provider allowlist and answers
`400` (an `EmporixValidationError`) for any other key; the error details name
the field, the rejected keys and the accepted ones. Keys nested inside an
accepted key (`thinking`, `thinking_config`, `reasoning`) are passed through
unchecked.

| `provider` | Accepted top-level keys |
|---|---|
| `openai`, `emporix_openai` | `temperature`, `top_p`, `max_tokens`, `max_completion_tokens`, `frequency_penalty`, `presence_penalty`, `seed`, `stop`, `logit_bias`, `logprobs`, `top_logprobs`, `reasoning`, `reasoning_effort`, `verbosity`, `truncation`, `store`, `include`, `service_tier` |
| `anthropic` | `temperature`, `top_p`, `top_k`, `max_tokens`, `stop_sequences`, `thinking`, `effort`, `betas`, `inference_geo` |
| `google` | `temperature`, `top_p`, `top_k`, `max_output_tokens`, `max_tokens`, `frequency_penalty`, `presence_penalty`, `seed`, `stop`, `safety_settings`, `thinking_budget`, `thinking_level`, `thinking_config`, `include_thoughts`, `media_resolution` |
| `self_hosted_ollama`, `self_hosted_vllm` | any key |

**The trap is an existing agent.** An agent saved before the allowlist can still
hold keys its provider does not accept; `getAgent` returns them and the agent
runs with them ignored. Feed that `llmConfig` back into `upsertAgent` unchanged
and the update answers `400` — remove those keys from `additionalParams` in the
same request. The SDK does not filter them for you. Not verified against a live
tenant.

### LLM and trigger values changed in the 2026-12-21 spec

Three changes in the generated types. Code that compiled against the
previous spec may stop compiling:

- **`baseProvider` is lowercase.** For `self_hosted_ollama` /
  `self_hosted_vllm`, `llmConfig.baseProvider` is now typed
  `"openai" | "google" | "anthropic"` (was `"OPENAI" | "GOOGLE" |
  "ANTHROPIC"`). The service accepts either case and returns lowercase, so
  switch on the lowercase values when you read an agent.
- **`temperature` can be `0.0`.** The allowed values are now `0.0`–`1.0` in
  steps of `0.1`. The spec also fixes the direction of the description: lower
  values make the output more deterministic. When `temperature` is omitted, the
  model provider's default applies.
- **`commerce_events` trigger `events` is an array.** It was typed as a single
  `string`. It now takes `string[]` with at least one unique entry. Use the
  names from `listCommerceEvents()`; any other value answers `400`.

```ts
triggers: [{ type: "commerce_events", config: { events: ["product.product-created"] } }],
```

Not verified against a live tenant.

### Built-in native tools: file generator and Emporix documentation

`getAgent(...).nativeTools` can contain two entries that are not stored as
tools: the file generator (`id: "file_generator"`, `type: "file"`) and, since
the 2026-12-21 spec, the Emporix documentation tool
(`id: "emporix_documentation"`, `type: "documentation"`). To enable one, add its
reserved id to the agent's `nativeTools`, for example
`nativeTools: [{ id: "emporix_documentation" }]` in `upsertAgent`. Creating a tool with either id through
`tools.upsert` answers `400`. A tool you create with `type: "file"` or
`type: "documentation"` under any other id does not enable either built-in. The
file generator only produces files when the caller's token has
`media.asset_manage`; the documentation tool needs no extra scope. Both read
back as `{ id, name, type, enabled: true }`. Not verified against a live tenant.

### `requiredScopes` and commerce-event agents (since the 2026-12-24 spec)

The spec now spells out how `requiredScopes` matches the caller:

| Value | Matches |
|---|---|
| `anonymous` | every caller |
| `customer` | a token with `ai.agentexecution_manage_own` |
| `employee` | a **signed-in employee** with `ai.agentexecution_manage`; a service (client credentials) token does not match |
| `integration` | a token with `ai.agentexecution_manage`, service tokens included |

Since the chat methods default to the service token, an agent restricted to
`employee` answers `403` to them. Add `integration`, or pass the employee's
auth context.

Leave `requiredScopes` empty on an agent with a `commerce_events` trigger. An
event run is not linked to a user, so a restriction such as `employee`
rejects it.

The trigger's `eventScopes` decides what the run may do. When it is omitted or
empty, the agent receives no `emporix-token` and its built-in domain tools keep
their default access. When it is set, the listed scopes **replace** that
default access, so list every scope the agent's tools need.

Not verified against a live tenant.

## Agentic chat

Both chat endpoints **return arrays** — the SDK preserves them verbatim.

```ts
// synchronous — ChatResponse[]
const replies = await client.ai.chat({ agentId: "support-bot", message: "Where is my order?" });
replies[0]?.message;

// continue the session: thread its id back as the second argument
await client.ai.chat(
  { agentId: "support-bot", message: "And when will it arrive?" },
  { sessionId: replies[0]?.sessionId! },
);

// asynchronous — JobIdResponse[] (HTTP 201)
const [{ jobId }] = await client.ai.chatAsync({ agentId: "support-bot", message: "…" });
```

All three chat methods take `(input, opts, auth)`: `opts.sessionId` is sent as
the `session-id` header — there is no `sessionId` field in the chat body — and
conversational memory also needs `enabledMemory` on the agent.

### Who may continue a session

Since 2026-12-17 a session belongs to the caller that first sent its
`session-id`. Every later chat and attachment call in that session must come
from the same caller, or the service answers `403` («The session is not
available for this caller»):

| Session started by | Can be continued by |
|---|---|
| a customer token | the same customer |
| an employee token | the same employee |
| an anonymous storefront token | the same anonymous session, and the customer who logs in with that anonymous token |
| an API client (service) token | any API client token of the tenant |
| a commerce event | nobody |

The chat methods default to the service token. A storefront that starts a
session for a shopper and continues it must pass the shopper's auth context as
the third argument on **every** call — mixing the two is now a `403`, not a
silently shared conversation. The `owner` field on
`client.ai.logs.listSessions` / `getSession` / `searchSessions` entries shows
who started a session (`type` is `CUSTOMER`, `EMPLOYEE`, `EXTERNAL`,
`ANONYMOUS` or `SYSTEM`; `id` is the customer ID, the employee's user ID, the
anonymous session ID or the API client ID). Not verified against a live tenant.

> **Changed in 4.0.0:** `chat` and `chatAsync` used to take `auth` second. It
> is third now, as on `chatStream`. A call that still passes an auth context
> second throws (`pass the auth context third`) rather than silently running on
> the service token: `chat(input, auth)` becomes `chat(input, {}, auth)`.

### Streaming (Server-Sent Events)

`chatStream` opens a `text/event-stream` and yields each SSE `data` payload
verbatim as a string (the upstream contract types the stream body as opaque, so
chunks are raw strings — parse them yourself if the agent emits JSON). Consume
with `for await`. Pass `sessionId` to continue an existing context (sent as the
`session-id` header; omit it and the server generates one).

```ts
for await (const chunk of client.ai.chatStream(
  { agentId: "support-bot", message: "Where is my order?" },
  { sessionId: "…" },
)) {
  process.stdout.write(chunk);
}
```

### Requests handed to another agent

Since 2026-12-18 an agent — for example the reserved `ai-assistant` agent
created from its template — can hand a chat request on to another agent, which
then answers it:

- **`chat`:** the reply's `agentId` is the agent that answered and `routedBy`
  the agent that handed the request on (`routedBy` is absent otherwise). If no
  agent could be selected, `chat` rejects with an `EmporixServerError` whose
  `status` is `502`. It is a POST, so the SDK does not retry it.
- **`chatStream`:** a `routing` event (`{ agent_id, agent_name?, reason? }`)
  arrives before the first token, and the `done` payload carries `routed_by`.
  If no agent could be selected, an `error` payload with
  `code: "ROUTING_FAILED"` is followed by `done`. `chatStream` yields only the
  `data` strings, not the event names, so tell a `routing` payload from `done`
  by its fields.
- **`chatAsync`:** agents that support only `chat` and `chatStream`, such as
  `ai-assistant`, answer `400` and no job is created.
- **Logs:** `AgentRequestLog` and `AgentSessionLog` entries carry `routedBy`.

Not verified against a live tenant.

## Conversations

```ts
const all = await client.ai.listConversations();
const hits = await client.ai.searchConversations({ q: "agentId:support-bot" });
```

## Agent building blocks (`tools`, `mcpServers`, `tokens`, `oauths`)

Each is a uniform CRUD sub-resource: `list · search · get · upsert · patch · delete`.

```ts
const tools = await client.ai.tools.list();
const server = await client.ai.mcpServers.get("my-mcp");

// OAuth config + the token holding its client secret
const { id: tokenId } = (await client.ai.tokens.upsert("gh-secret", {
  name: "gh-secret",
  value: process.env.GH_SECRET!,
})) ?? {};
await client.ai.oauths.upsert("gh-app", {
  url: "https://github.com/login/oauth/access_token",
  clientId: "Iv1.abc",
  grantType: "client_credentials",
  clientSecretToken: { id: tokenId! },
});
```

`upsert` resolves to `{ id }` on create (HTTP 201) and `undefined` on update
(HTTP 204). `patch` uses the UPPERCASE op enum (`ADD | REMOVE | REPLACE`), not
RFC-6902. Pass `{ force: true }` to `upsert`/`delete` to cascade over
dependents.

## Jobs, templates, logs, analytics

```ts
const jobs = await client.ai.jobs.list();                 // /jobs (not /agentic)
const [{ jobId }] = await client.ai.chatAsync({ agentId: "bot", message: "…" });
const job = await client.ai.jobs.get(jobId);

const { id: agentId } = await client.ai.templates.clone("support", {
  userPrompt: "Handle returns",
});

const errors = await client.ai.logs.searchSessions({ q: "severity:ERROR" });
const metrics = await client.ai.analytics.get({ agentId: "support" });
const exec = await client.ai.analytics.executions({
  agentIds: "support,sales",
  granularity: "WEEK",
});
```

`templates.clone` takes an optional `id` for the new agent. Some templates
reserve a fixed id, for example `ai-assistant`: omit `id` to get it. A
different `id`, or the reserved id sent to another template, answers `400`. If
the reserved agent already exists, the call answers `409` and the agent is not
changed. `upsertAgent` cannot create a reserved id (`400`), but updates it once
it exists. Templates gated behind a tenant feature are not listed for tenants
without it, and cloning one there answers `404`. Not verified against a live
tenant.

## Models, commerce events, attachments, export/import

```ts
const models = await client.ai.listModels();
const events = await client.ai.listCommerceEvents();

const { id, sessionId } = await client.ai.uploadAttachment("bot", file); // file: Blob | File
// The session travels as the `session-id` header, the file as `attachments`.
for await (const chunk of client.ai.chatStream(
  { agentId: "bot", message: "See attachment", attachments: [{ attachmentId: id! }] },
  { sessionId: sessionId! },
)) {
  /* … */
}

// Hand the same file to a second agent instead of uploading it twice (200).
await client.ai.reuseAttachment("other-bot", id!, { sessionId: sessionId! });

// Without a session, the service opens one — use the id it returns.
const reused = await client.ai.reuseAttachment("other-bot", mediaAssetId);

const bundle = await client.ai.exportAgents({ agentIds: ["bot"] });
await client.ai.importAgents({ data: bundle.data, checksum: bundle.checksum });
```

The endpoint takes **exactly one** of the file or an `attachmentId` — both or
neither is a `400`, which is why these are two methods rather than one
overloaded call. `uploadAttachment` answers `201` with the new `{ id, sessionId }`,
`reuseAttachment` answers `200` with the same shape. `sessionId` is optional on
both: omit it and the service opens a session and returns its id. With the
`ai.agentexecution_manage` scope, `reuseAttachment` accepts any media asset id,
not only one uploaded to the session.

To chat about the file, the chat request must carry that `sessionId` as the
`session-id` **header** and list the file under `attachments`, addressed to the
same `agentId` the file was attached to — otherwise the service answers `400`.
All three chat methods send it from `opts.sessionId`, so `chat` and `chatAsync`
work exactly like the `chatStream` example above; the chat body has no
`sessionId` field.

> Until 2026-09-25 the reuse answered `204` with no body and required the
> `session-id` header. The SDK followed: `reuseAttachment` now resolves to the
> attachment instead of `undefined`, and `sessionId` is optional.

## Searching and paging

Every search — `searchAgents`, `searchConversations`, `search` on `tools`,
`mcpServers`, `tokens`, `oauths`, `templates` and `jobs`, and
`logs.searchRequests` / `logs.searchSessions` — takes `pageNumber`, `pageSize`,
`sort` and `fields` next to `q`. Emporix reads them from the query string, so
the SDK sends them there and puts only `q` in the body. Without them a search
returns only the server's first page.

```ts
const page2 = await client.ai.logs.searchRequests({
  q: "severity:ERROR",
  pageNumber: 2,
  pageSize: 100,
  sort: "_id:DESC",
});
```

The `list` methods take the same keys, as a query object before `auth` — including
`listAgents` and `listConversations`, which used to take `auth` alone. That call
still works, so `listAgents(auth)` and `listAgents({ pageNumber: 2 }, auth)` both do
what they say; without paging keys a list returns the server's first page.

## Log and job fields that arrived with the spec

- Agent request and session logs carry `promptTokens` and `completionTokens`
  (per request, and rolled up per session).
- `handOff` on agent responses is **deprecated** and no longer used — ignore it.
- Upstream added cursor pagination (`next` / `prev` query parameters,
  `X-Next-Cursor` / `X-Prev-Cursor` response headers) to the log and job
  listings. **Not reachable through this SDK yet:** `logs.*` and `jobs.*` return
  plain arrays, so the cursor headers are dropped. Page with `pageNumber` /
  `pageSize`, which upstream still supports — on the searches too, see
  [Searching and paging](#searching-and-paging).

## Overriding the token

All methods take an optional trailing `auth` argument (default: the `"backend"`
service credential set). Pass `auth.service("other-set")` to use a different
configured credential set, or `auth.raw(token)` for a pre-obtained token.
(`deleteAgent`'s options object comes *after* `auth`:
`deleteAgent(id, auth, { force })`.)

## Out of scope

The facade now covers every `ai-service` operation. Note the AI Service API is
version `0.0.1` (unstable); shapes may change. There is no React binding — the
service is server-side only.
