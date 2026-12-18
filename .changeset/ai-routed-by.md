---
"@viu/emporix-sdk": minor
---

feat(sdk): add routedBy to the ai ChatResponse for requests handed to another agent

Emporix agents such as `ai-assistant` can now hand a chat request on to another
agent. `client.ai.chat` replies carry an optional `routedBy` — the agent that
handed the request on — while `agentId` is the agent that answered. If no agent
could be selected, `chat` rejects with an `EmporixServerError` (`status` 502),
and `chatStream` emits an `error` payload with `code: "ROUTING_FAILED"`. The
JSDoc and `docs/ai.md` also describe the new `routing` stream payload, the
`400` from `chatAsync` for chat-only agents, and reserved agent ids on
`templates.clone` (`id`, `400`, `409`) and `upsertAgent`.
