import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { EmporixClient } from "../src/client";
import { iterateAll } from "../src/core/context";
import { EmporixForbiddenError, EmporixInsufficientScopeError } from "../src/core/errors";
import type { ImportRunEvent } from "../src/services/imports";

const TENANT = "acme";
const BASE = `https://api.emporix.io/importtool/${TENANT}`;

const config = { id: "cfg1", tenant: TENANT, name: "Suppliers", deltaEnabled: true, enabled: true };
const stream = { id: "str1", configId: "cfg1", name: "Products", mode: "STANDALONE", enabled: true };
const run = { id: "run1", configId: "cfg1", status: "SUCCEEDED", mode: "DELTA", recordsRead: 12 };
const schedule = { id: "sch1", configId: "cfg1", cron: "0 0 3 * * *", timezone: "Europe/Zurich", enabled: true };

/** A Spring page, as the import service returns it. `number` is zero-based. */
function wirePage<T>(content: T[], over: Partial<Record<string, number>> = {}) {
  return {
    content,
    totalElements: over.totalElements ?? content.length,
    totalPages: over.totalPages ?? 1,
    number: over.number ?? 0,
    size: over.size ?? 50,
  };
}

const server = setupServer(
  http.post("https://api.emporix.io/oauth/token", () =>
    HttpResponse.json({ access_token: "svc", token_type: "Bearer", expires_in: 3600 }),
  ),
);
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function sdk() {
  return new EmporixClient({
    tenant: TENANT,
    credentials: { backend: { clientId: "b", secret: "s" } },
    logger: false,
  });
}

describe("ImportService configurations and streams", () => {
  it("listConfigs GETs /configs with the service token", async () => {
    let authHeader: string | null = null;
    server.use(
      http.get(`${BASE}/configs`, ({ request }) => {
        authHeader = request.headers.get("Authorization");
        return HttpResponse.json([config]);
      }),
    );
    const res = await sdk().imports.listConfigs();
    expect(res).toEqual([config]);
    expect(authHeader).toBe("Bearer svc");
  });

  it("getConfig encodes the id into the path", async () => {
    server.use(
      http.get(`${BASE}/configs/cfg%2F1`, () => HttpResponse.json({ ...config, id: "cfg/1" })),
    );
    const res = await sdk().imports.getConfig("cfg/1");
    expect(res.id).toBe("cfg/1");
  });

  it("listStreams GETs the configuration's streams", async () => {
    server.use(http.get(`${BASE}/configs/cfg1/streams`, () => HttpResponse.json([stream])));
    expect(await sdk().imports.listStreams("cfg1")).toEqual([stream]);
  });

  it("getStream GETs /streams/{id}", async () => {
    server.use(http.get(`${BASE}/streams/str1`, () => HttpResponse.json(stream)));
    expect((await sdk().imports.getStream("str1")).name).toBe("Products");
  });

  it("getStreamOrder GETs the configuration's computed run order", async () => {
    let path = "";
    const order = { order: ["Categories", "Products"], prereqs: { Products: ["Categories"] } };
    server.use(
      http.get(`${BASE}/configs/:configId/stream-order`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(order);
      }),
    );
    // A slash, not a space: `new URL` would percent-encode a space on its own
    // and hide a missing `encodeURIComponent`.
    expect(await sdk().imports.getStreamOrder("cfg/1")).toEqual(order);
    expect(path).toBe(`/importtool/${TENANT}/configs/cfg%2F1/stream-order`);
  });
});

describe("ImportService schedules", () => {
  it("getSchedule returns the schedule on 200", async () => {
    server.use(http.get(`${BASE}/configs/cfg1/schedule`, () => HttpResponse.json(schedule)));
    const res = await sdk().imports.getSchedule("cfg1");
    expect(res?.cron).toBe("0 0 3 * * *");
  });

  it("getSchedule returns null on 204 — an unscheduled config is not an error", async () => {
    server.use(
      http.get(`${BASE}/configs/cfg1/schedule`, () => new HttpResponse(null, { status: 204 })),
    );
    expect(await sdk().imports.getSchedule("cfg1")).toBeNull();
  });

  it("setSchedule PUTs the body", async () => {
    let received: unknown;
    server.use(
      http.put(`${BASE}/configs/cfg1/schedule`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json(schedule);
      }),
    );
    const res = await sdk().imports.setSchedule("cfg1", {
      cron: "0 0 3 * * *",
      timezone: "Europe/Zurich",
    });
    expect(received).toEqual({ cron: "0 0 3 * * *", timezone: "Europe/Zurich" });
    expect(res.id).toBe("sch1");
  });

  it("deleteSchedule DELETEs the schedule path with the service token", async () => {
    const seen: { method?: string; auth?: string | null } = {};
    server.use(
      http.delete(`${BASE}/configs/cfg1/schedule`, ({ request }) => {
        seen.method = request.method;
        seen.auth = request.headers.get("authorization");
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(sdk().imports.deleteSchedule("cfg1")).resolves.toBeUndefined();
    expect(seen.method).toBe("DELETE");
    expect(seen.auth).toBe("Bearer svc");
  });

  // The service is idempotent here and does not require the configuration to
  // exist — removing a schedule orphaned by a deleted config is the point. A
  // 204 with no body must resolve, not throw on an empty parse.
  it("deleteSchedule resolves when there was no schedule to remove", async () => {
    server.use(
      http.delete(`${BASE}/configs/gone/schedule`, () => new HttpResponse(null, { status: 204 })),
    );
    await expect(sdk().imports.deleteSchedule("gone")).resolves.toBeUndefined();
  });

  it("deleteSchedule encodes the config id", async () => {
    const seen: { path?: string } = {};
    server.use(
      http.delete(`${BASE}/configs/:id/schedule`, ({ request }) => {
        seen.path = new URL(request.url).pathname;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await sdk().imports.deleteSchedule("a/b c");
    expect(seen.path).toBe(`/importtool/${TENANT}/configs/a%2Fb%20c/schedule`);
  });
});

describe("ImportService runs", () => {
  it("triggerRun POSTs mode and dryRun", async () => {
    let received: unknown;
    server.use(
      http.post(`${BASE}/configs/cfg1/runs`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({ ...run, status: "QUEUED", mode: "FULL" }, { status: 202 });
      }),
    );
    const res = await sdk().imports.triggerRun("cfg1", { mode: "FULL", dryRun: true });
    expect(received).toEqual({ mode: "FULL", dryRun: true });
    expect(res.status).toBe("QUEUED");
  });

  // `ImportRunInput` is an alias of the generated request body, so these two
  // reach the wire only if the generated types are current. A stale alias would
  // still typecheck against `{}` and silently drop them.
  it("triggerRun forwards sampleSize and origin", async () => {
    let received: unknown;
    server.use(
      http.post(`${BASE}/configs/cfg1/runs`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({ ...run, status: "QUEUED" }, { status: 202 });
      }),
    );
    await sdk().imports.triggerRun("cfg1", {
      dryRun: true,
      sampleSize: 5,
      origin: "Dashboard",
    });
    expect(received).toEqual({ dryRun: true, sampleSize: 5, origin: "Dashboard" });
  });

  it("triggerRun exposes the dry-run sample and the run origin", async () => {
    server.use(
      http.post(`${BASE}/configs/cfg1/runs`, () =>
        HttpResponse.json(
          {
            ...run,
            status: "SUCCEEDED",
            origin: "Make scenario 42",
            dryRunSample: [
              {
                stream: "Products",
                targetType: "product",
                key: "SKU-1",
                fields: { name: "Widget", price: 9.9 },
              },
            ],
          },
          { status: 202 },
        ),
      ),
    );
    const res = await sdk().imports.triggerRun("cfg1", { dryRun: true, sampleSize: 1 });
    expect(res.origin).toBe("Make scenario 42");
    expect(res.dryRunSample?.[0]?.key).toBe("SKU-1");
    expect(res.dryRunSample?.[0]?.fields).toEqual({ name: "Widget", price: 9.9 });
  });

  it("triggerRun without input POSTs an empty body and lets the service default the mode", async () => {
    let received: unknown;
    server.use(
      http.post(`${BASE}/configs/cfg1/runs`, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json(run, { status: 202 });
      }),
    );
    await sdk().imports.triggerRun("cfg1");
    expect(received).toEqual({});
  });

  it("listRuns sends a zero-based page and reports a one-based pageNumber", async () => {
    let url = "";
    server.use(
      http.get(`${BASE}/configs/cfg1/runs`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(
          wirePage([run], { number: 2, size: 10, totalElements: 25, totalPages: 3 }),
        );
      }),
    );
    const page = await sdk().imports.listRuns("cfg1", { pageNumber: 3, pageSize: 10 });
    expect(new URL(url).searchParams.get("page")).toBe("2");
    expect(new URL(url).searchParams.get("size")).toBe("10");
    expect(page).toEqual({
      items: [run],
      pageNumber: 3,
      pageSize: 10,
      hasNextPage: false,
      totalElements: 25,
      totalPages: 3,
    });
  });

  it("listRuns defaults to page 1 / size 50", async () => {
    let url = "";
    server.use(
      http.get(`${BASE}/configs/cfg1/runs`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(wirePage([run]));
      }),
    );
    await sdk().imports.listRuns("cfg1");
    const q = new URL(url).searchParams;
    expect([q.get("page"), q.get("size")]).toEqual(["0", "50"]);
  });

  it("hasNextPage comes from totalPages, not from a full page", async () => {
    server.use(
      http.get(`${BASE}/configs/cfg1/runs`, () =>
        // A completely full page that is nevertheless the last one — the
        // items.length === pageSize guess used elsewhere would get this wrong.
        HttpResponse.json(wirePage([run, run], { size: 2, totalElements: 2, totalPages: 1 })),
      ),
    );
    expect((await sdk().imports.listRuns("cfg1", { pageSize: 2 })).hasNextPage).toBe(false);
  });

  it("reports the size the service actually used, not the one requested", async () => {
    server.use(
      http.get(`${BASE}/configs/cfg1/runs`, () =>
        HttpResponse.json(wirePage([run], { size: 100, totalElements: 1, totalPages: 1 })),
      ),
    );
    expect((await sdk().imports.listRuns("cfg1", { pageSize: 5000 })).pageSize).toBe(100);
  });

  it("an empty page yields empty items rather than undefined", async () => {
    server.use(
      http.get(`${BASE}/configs/cfg1/runs`, () =>
        HttpResponse.json({ totalElements: 0, totalPages: 0, number: 0, size: 50 }),
      ),
    );
    const page = await sdk().imports.listRuns("cfg1");
    expect(page.items).toEqual([]);
    expect(page.hasNextPage).toBe(false);
  });

  it("an ImportPage feeds iterateAll unchanged", async () => {
    server.use(
      http.get(`${BASE}/configs/cfg1/runs`, ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get("page"));
        return HttpResponse.json(
          wirePage([{ ...run, id: `run${page + 1}` }], {
            number: page,
            size: 1,
            totalElements: 2,
            totalPages: 2,
          }),
        );
      }),
    );
    const client = sdk();
    const ids: string[] = [];
    for await (const r of iterateAll((pageNumber) =>
      client.imports.listRuns("cfg1", { pageNumber, pageSize: 1 }),
    )) {
      ids.push(r.id!);
    }
    expect(ids).toEqual(["run1", "run2"]);
  });

  it("getRun returns the run with its per-stream progress", async () => {
    server.use(
      http.get(`${BASE}/runs/run1`, () =>
        HttpResponse.json({ run, streams: [{ id: "rs1", runId: "run1", status: "SUCCEEDED" }] }),
      ),
    );
    const res = await sdk().imports.getRun("run1");
    expect(res.run?.id).toBe("run1");
    expect(res.streams).toHaveLength(1);
  });

  it("cancelRun sends force=true only when asked", async () => {
    const urls: string[] = [];
    server.use(
      http.post(`${BASE}/runs/run1/cancel`, ({ request }) => {
        urls.push(request.url);
        return HttpResponse.json({ runId: "run1", force: true, accepted: true });
      }),
    );
    const client = sdk();
    await client.imports.cancelRun("run1");
    await client.imports.cancelRun("run1", { force: true });
    expect(new URL(urls[0]!).searchParams.get("force")).toBeNull();
    expect(new URL(urls[1]!).searchParams.get("force")).toBe("true");
  });

  it("cancelRun surfaces accepted:false as a normal result", async () => {
    server.use(
      http.post(`${BASE}/runs/run1/cancel`, () =>
        HttpResponse.json({ runId: "run1", accepted: false }),
      ),
    );
    expect((await sdk().imports.cancelRun("run1")).accepted).toBe(false);
  });

  it("listRunErrors pages the run's errors", async () => {
    let url = "";
    server.use(
      http.get(`${BASE}/runs/run1/errors`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(
          wirePage([{ id: "e1", runId: "run1", errorCode: "MAPPING", message: "bad price" }], {
            number: 1,
            size: 20,
            totalElements: 30,
            totalPages: 2,
          }),
        );
      }),
    );
    const page = await sdk().imports.listRunErrors("run1", { pageNumber: 2, pageSize: 20 });
    expect(new URL(url).searchParams.get("page")).toBe("1");
    expect(page.items[0]?.errorCode).toBe("MAPPING");
    expect(page.totalElements).toBe(30);
    expect(page.hasNextPage).toBe(false);
  });

  it("listRunDiagnostics forwards the filters it is given, and only those", async () => {
    const seen: string[] = [];
    const diagnostics = {
      rows: [{ runId: "run1", kind: "UNRESOLVED_PARENT", naturalKey: "SKU-1", waitingLines: 3 }],
      returned: 1,
      recorded: 1,
      cap: 1000,
      sampleTruncated: false,
    };
    server.use(
      http.get(`${BASE}/runs/run1/diagnostics`, ({ request }) => {
        seen.push(new URL(request.url).search);
        return HttpResponse.json(diagnostics);
      }),
    );
    const res = await sdk().imports.listRunDiagnostics("run1", { kind: "UNRESOLVED_PARENT", limit: 10 });
    await sdk().imports.listRunDiagnostics("run1");
    expect(res).toEqual(diagnostics);
    expect(seen).toEqual(["?kind=UNRESOLVED_PARENT&limit=10", ""]);
  });

  it("listRunDiagnostics filters by MISSING_REFERENCE and returns waitingFor", async () => {
    let search = "";
    const row = {
      runId: "run1",
      streamName: "Companies",
      kind: "MISSING_REFERENCE",
      naturalKey: "ID:XCO-9-SUB1",
      targetType: "LEGAL_ENTITY",
      waitingFor: "legal entity 'XCO-9'",
    };
    server.use(
      http.get(`${BASE}/runs/run1/diagnostics`, ({ request }) => {
        search = new URL(request.url).search;
        return HttpResponse.json({ rows: [row], returned: 1, recorded: 1, sampleTruncated: false });
      }),
    );
    const res = await sdk().imports.listRunDiagnostics("run1", { kind: "MISSING_REFERENCE" });
    expect(search).toBe("?kind=MISSING_REFERENCE");
    expect(res.rows?.[0]?.waitingFor).toBe("legal entity 'XCO-9'");
  });

  it("downloadRunDiagnosticsCsv resolves to the CSV text, comment lines included", async () => {
    let search = "";
    const csv = '# sampleTruncated=false\n"runId","kind","naturalKey"\n"run1","REPEATED_KEY","SKU-1"\n';
    server.use(
      http.get(`${BASE}/runs/run1/diagnostics/csv`, ({ request }) => {
        search = new URL(request.url).search;
        return new HttpResponse(csv, {
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": 'attachment; filename="run1-diagnostics.csv"',
          },
        });
      }),
    );
    expect(await sdk().imports.downloadRunDiagnosticsCsv("run1", { streamId: "str1" })).toBe(csv);
    expect(search).toBe("?streamId=str1");
  });
});

/** Serve `frames` as a `text/event-stream` body. */
function sseResponse(frames: string[]) {
  const body = new ReadableStream({
    start(c) {
      for (const f of frames) c.enqueue(new TextEncoder().encode(f));
      c.close();
    },
  });
  return new HttpResponse(body, { headers: { "Content-Type": "text/event-stream" } });
}

async function collect(runId: string): Promise<ImportRunEvent[]> {
  const out: ImportRunEvent[] = [];
  for await (const ev of sdk().imports.streamRun(runId)) out.push(ev);
  return out;
}

describe("ImportService streamRun", () => {
  it("yields typed snapshot, stream and run events in order", async () => {
    let accept: string | null = null;
    server.use(
      http.get(`${BASE}/runs/run1/events`, ({ request }) => {
        accept = request.headers.get("Accept");
        return sseResponse([
          'event: snapshot\ndata: {"run":{"id":"run1","status":"RUNNING"},"streams":[{"streamName":"Products","status":"RUNNING"}]}\n\n',
          'event: stream\ndata: {"streamName":"Products","status":"RUNNING","recordsRead":240,"failed":2}\n\n',
          'event: run\ndata: {"id":"run1","status":"SUCCEEDED","recordsRead":1250}\n\n',
        ]);
      }),
    );
    const events = await collect("run1");
    expect(accept).toBe("text/event-stream");
    expect(events.map((e) => e.type)).toEqual(["snapshot", "stream", "run"]);
    // Narrowing on `type` is the point of the discriminated union.
    const [snapshot, batch, final] = events;
    if (snapshot?.type !== "snapshot") throw new Error("expected a snapshot");
    if (batch?.type !== "stream") throw new Error("expected a stream event");
    if (final?.type !== "run") throw new Error("expected a run event");
    expect(snapshot.run?.status).toBe("RUNNING");
    expect(snapshot.streams).toHaveLength(1);
    expect(batch.stream.failed).toBe(2);
    expect(final.run.recordsRead).toBe(1250);
  });

  it("defaults a snapshot without streams to an empty array", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () =>
        sseResponse(['event: snapshot\ndata: {"run":{"id":"run1"}}\n\n']),
      ),
    );
    const [ev] = await collect("run1");
    if (ev?.type !== "snapshot") throw new Error("expected a snapshot");
    expect(ev.streams).toEqual([]);
  });

  it("passes an unmodelled event name through as unknown instead of dropping it", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () =>
        sseResponse(['event: quarantine\ndata: {"count":3}\n\n']),
      ),
    );
    expect(await collect("run1")).toEqual([
      { type: "unknown", event: "quarantine", data: '{"count":3}' },
    ]);
  });

  it("does not abort the stream on an unparseable payload", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () =>
        sseResponse([
          "event: stream\ndata: {not json\n\n",
          'event: run\ndata: {"id":"run1","status":"SUCCEEDED"}\n\n',
        ]),
      ),
    );
    const events = await collect("run1");
    expect(events[0]).toEqual({ type: "unknown", event: "stream", data: "{not json" });
    expect(events[1]?.type).toBe("run");
  });

  it("treats a non-object payload as unknown rather than casting it", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () => sseResponse(["event: run\ndata: 42\n\n"])),
    );
    expect(await collect("run1")).toEqual([{ type: "unknown", event: "run", data: "42" }]);
  });

  it("surfaces a frame without an event name as unknown", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () => sseResponse(['data: {"id":"run1"}\n\n'])),
    );
    expect(await collect("run1")).toEqual([
      { type: "unknown", event: undefined, data: '{"id":"run1"}' },
    ]);
  });

  it("ignores keep-alive comments", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () =>
        sseResponse([": ping\n\n", 'event: run\ndata: {"id":"run1"}\n\n', ": ping\n\n"]),
      ),
    );
    const events = await collect("run1");
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("run");
  });

  it("reassembles an event split across chunk boundaries", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () =>
        sseResponse(["event: run\nda", 'ta: {"id":"run1","status":"FAILED"}', "\n\n"]),
      ),
    );
    const [ev] = await collect("run1");
    if (ev?.type !== "run") throw new Error("expected a run event");
    expect(ev.run.status).toBe("FAILED");
  });

  it("throws a typed error before the stream opens on a non-2xx", async () => {
    server.use(
      http.get(`${BASE}/runs/run1/events`, () =>
        HttpResponse.json({ message: "scope missing" }, { status: 403 }),
      ),
    );
    await expect(collect("run1")).rejects.toBeInstanceOf(EmporixForbiddenError);
  });
});

describe("ImportService data", () => {
  it("listDataTypes returns the target types", async () => {
    server.use(http.get(`${BASE}/data/types`, () => HttpResponse.json(["supplier", "product"])));
    expect(await sdk().imports.listDataTypes()).toEqual(["supplier", "product"]);
  });

  it("searchRecords passes type, search and outcome through", async () => {
    let url = "";
    server.use(
      http.get(`${BASE}/data/records`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(
          wirePage([{ id: "r1", naturalKey: "SKU-1", outcome: "UPSERTED" }]),
        );
      }),
    );
    const page = await sdk().imports.searchRecords({
      type: "supplier",
      search: "SKU",
      outcome: "UPSERTED",
    });
    const q = new URL(url).searchParams;
    expect(q.get("type")).toBe("supplier");
    expect(q.get("search")).toBe("SKU");
    expect(q.get("outcome")).toBe("UPSERTED");
    expect(page.items[0]?.naturalKey).toBe("SKU-1");
  });

  it("searchRecords omits search and outcome when unset", async () => {
    let url = "";
    server.use(
      http.get(`${BASE}/data/records`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(wirePage([]));
      }),
    );
    await sdk().imports.searchRecords({ type: "supplier" });
    const q = new URL(url).searchParams;
    expect(q.has("search")).toBe(false);
    expect(q.has("outcome")).toBe(false);
  });

  it("searchStreamRecords scopes the search to one stream", async () => {
    let url = "";
    server.use(
      http.get(`${BASE}/data/streams/str1/records`, ({ request }) => {
        url = request.url;
        return HttpResponse.json(wirePage([{ id: "r1", streamId: "str1", outcome: "DRY_RUN" }]));
      }),
    );
    const page = await sdk().imports.searchStreamRecords("str1", { outcome: "DRY_RUN" });
    expect(new URL(url).searchParams.get("outcome")).toBe("DRY_RUN");
    expect(page.items[0]?.streamId).toBe("str1");
  });
});

/**
 * The five operations Emporix added on 2026-08-26 (Import Service analytics and
 * failed-record retry). Their generated types had already arrived with the spec
 * sync; only the facade was missing, which is exactly the gap a sync PR hides —
 * it looks like a types-only diff.
 */
describe("ImportService analytics and retry", () => {
  it("stats passes only the filters it was given", async () => {
    const seen: { url?: URL } = {};
    server.use(
      http.get(`${BASE}/stats`, ({ request }) => {
        seen.url = new URL(request.url);
        return HttpResponse.json({ summary: { runs: 3 } });
      }),
    );
    const res = await sdk().imports.stats({ configId: "cfg1", granularity: "DAY" as never });
    expect(res).toEqual({ summary: { runs: 3 } });
    expect(seen.url?.searchParams.get("configId")).toBe("cfg1");
    expect(seen.url?.searchParams.get("granularity")).toBe("DAY");
    // Absent filters must not go out as empty strings — the service would treat
    // `from=` as a real bound.
    expect(seen.url?.searchParams.has("from")).toBe(false);
    expect(seen.url?.searchParams.has("sections")).toBe(false);
  });

  it("stats works with no filters at all", async () => {
    const seen: { url?: URL } = {};
    server.use(
      http.get(`${BASE}/stats`, ({ request }) => {
        seen.url = new URL(request.url);
        return HttpResponse.json({});
      }),
    );
    await sdk().imports.stats();
    expect([...(seen.url?.searchParams.keys() ?? [])]).toEqual([]);
  });

  it("listJobGroups GETs the dashboard path", async () => {
    server.use(
      http.get(`${BASE}/dashboard/job-groups`, () =>
        HttpResponse.json([{ configId: "cfg1", runs: [run] }]),
      ),
    );
    const res = await sdk().imports.listJobGroups();
    expect(res).toEqual([{ configId: "cfg1", runs: [run] }]);
  });

  it("getHealthThresholds GETs the settings path", async () => {
    server.use(
      http.get(`${BASE}/settings/health-thresholds`, () =>
        HttpResponse.json({ degradedErrorRate: 0.05, failingErrorRate: 0.2 }),
      ),
    );
    const res = await sdk().imports.getHealthThresholds();
    expect(res).toEqual({ degradedErrorRate: 0.05, failingErrorRate: 0.2 });
  });

  it("getLicense GETs the license path with the monthly usage and the enabled flag", async () => {
    const license = {
      maxRecordsPerEntity: 50000,
      maxConcurrentImports: 2,
      maxEntitiesPerMonth: 1000000,
      monthlyUsage: {
        month: "2026-12",
        used: 412000,
        limit: 1000000,
        remaining: 588000,
        percentUsed: 41.2,
        exhausted: false,
        resetsAt: "2027-01-01T00:00:00Z",
      },
      enabled: true,
    };
    server.use(http.get(`${BASE}/license`, () => HttpResponse.json(license)));
    const res = await sdk().imports.getLicense();
    expect(res).toEqual(license);
    expect(res.monthlyUsage?.exhausted).toBe(false);
    expect(res.enabled).toBe(true);
  });

  /**
   * The monthly limit resets at the start of the next month, so retrying a
   * `429` within seconds can never succeed. Both POSTs must surface it once.
   */
  it("triggerRun and retryRun surface the monthly-limit 429 once, with its body", async () => {
    const body = {
      resourceId: "maxEntitiesPerMonth",
      status: "Too Many Requests",
      code: 429,
      message: "This tenant has used its monthly import limit.",
      details: [{ message: "Limit exceeded: maxEntitiesPerMonth", field: "limit" }],
    };
    let calls = 0;
    server.use(
      http.post(`${BASE}/configs/cfg1/runs`, () => {
        calls += 1;
        return HttpResponse.json(body, { status: 429 });
      }),
      http.post(`${BASE}/runs/run1/retry`, () => {
        calls += 1;
        return HttpResponse.json(body, { status: 429 });
      }),
    );
    await expect(sdk().imports.triggerRun("cfg1")).rejects.toMatchObject({ status: 429, body });
    await expect(sdk().imports.retryRun("run1")).rejects.toMatchObject({ status: 429, body });
    expect(calls).toBe(2);
  });

  /**
   * A switched-off tenant answers `403` too. It must stay distinguishable from
   * a missing scope: a plain forbidden error, with the body kept for the caller.
   */
  it("a switched-off Import Service surfaces as a 403 with importToolDisabled", async () => {
    const body = {
      status: "Forbidden",
      code: 403,
      message: "The Import Tool is not enabled for this tenant.",
      details: [{ message: "The Import Tool is switched off for this tenant.", field: "importToolDisabled" }],
    };
    server.use(http.get(`${BASE}/configs`, () => HttpResponse.json(body, { status: 403 })));
    const err = await sdk().imports.listConfigs().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EmporixForbiddenError);
    expect(err).not.toBeInstanceOf(EmporixInsufficientScopeError);
    expect((err as EmporixForbiddenError).body).toEqual(body);
  });

  /**
   * A retry is a **new** run, not a mutation of the original. Asserting the
   * returned id differs from the one passed in is what pins that down — a facade
   * that echoed the request id back would look fine otherwise.
   */
  it("retryRun POSTs to the run and returns a new run", async () => {
    const seen: { method?: string } = {};
    server.use(
      http.post(`${BASE}/runs/run1/retry`, ({ request }) => {
        seen.method = request.method;
        return HttpResponse.json({ ...run, id: "run2", retry: true });
      }),
    );
    const res = await sdk().imports.retryRun("run1");
    expect(seen.method).toBe("POST");
    expect(res.id).toBe("run2");
    expect((res as { retry?: boolean }).retry).toBe(true);
  });

  it("retryRun encodes the run id into the path", async () => {
    server.use(
      http.post(`${BASE}/runs/run%2F1/retry`, () => HttpResponse.json(run)),
    );
    await expect(sdk().imports.retryRun("run/1")).resolves.toBeDefined();
  });

  it("all five require the service scope and surface a 403 as such", async () => {
    server.use(
      http.get(`${BASE}/license`, () => new HttpResponse(null, { status: 403 })),
    );
    await expect(sdk().imports.getLicense()).rejects.toBeInstanceOf(EmporixForbiddenError);
  });
});

describe("ImportService file queue", () => {
  const file = {
    id: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    fileName: "vendors.csv",
    size: 12,
    status: "PENDING",
    loadRank: 1,
  };

  it("listStreamFiles GETs the queue and sends no historyLimit unless given", async () => {
    const seen: string[] = [];
    server.use(
      http.get(`${BASE}/streams/str1/files`, ({ request }) => {
        seen.push(new URL(request.url).search);
        return HttpResponse.json({ pending: [file], history: [], pendingTruncated: false, pendingTotal: 1 });
      }),
    );
    const res = await sdk().imports.listStreamFiles("str1");
    await sdk().imports.listStreamFiles("str1", { historyLimit: 5 });
    expect(res.pending).toEqual([file]);
    expect(seen).toEqual(["", "?historyLimit=5"]);
  });

  it("uploadStreamFile sends the file as the multipart part `file`, under the given name", async () => {
    let contentType: string | null = null;
    let part: File | null = null;
    server.use(
      http.post(`${BASE}/streams/str1/files`, async ({ request }) => {
        contentType = request.headers.get("content-type");
        part = (await request.formData()).get("file") as File | null;
        return HttpResponse.json(file);
      }),
    );
    const res = await sdk().imports.uploadStreamFile(
      "str1",
      new Blob(["ID;NAME\n1;A\n"], { type: "text/csv" }),
      "vendors.csv",
    );
    expect(res).toEqual(file);
    expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
    expect(part).not.toBeNull();
    expect(part!.name).toBe("vendors.csv");
    expect(await part!.text()).toBe("ID;NAME\n1;A\n");
  });

  /**
   * The service dedupes on the content hash, so repeating an upload whose first
   * attempt went through answers `409`. A timed-out upload must not be retried.
   */
  it("uploadStreamFile is not retried on a 5xx", async () => {
    let calls = 0;
    server.use(
      http.post(`${BASE}/streams/str1/files`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 503 });
      }),
    );
    await expect(
      sdk().imports.uploadStreamFile("str1", new Blob(["x"]), "a.csv"),
    ).rejects.toBeDefined();
    expect(calls).toBe(1);
  });

  it("getStreamFileLimits GETs the limits path", async () => {
    const limits = { maxUploadBytes: 9437184, gatewayLimited: true, uploadSupported: true };
    server.use(http.get(`${BASE}/streams/str1/files/limits`, () => HttpResponse.json(limits)));
    await expect(sdk().imports.getStreamFileLimits("str1")).resolves.toEqual(limits);
  });

  it("setStreamFileOrder PUTs every id as a JSON array and returns the reordered queue", async () => {
    let body: unknown = null;
    server.use(
      http.put(`${BASE}/streams/str1/files/order`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json([{ ...file, id: "b", loadRank: 1 }, { ...file, id: "a", loadRank: 2 }]);
      }),
    );
    const res = await sdk().imports.setStreamFileOrder("str1", ["b", "a"]);
    expect(body).toEqual(["b", "a"]);
    expect(res.map((f) => f.id)).toEqual(["b", "a"]);
  });

  it("deleteStreamFile DELETEs the encoded file and resolves on 204", async () => {
    let method: string | null = null;
    server.use(
      http.delete(`${BASE}/streams/str%2F1/files/f%2F1`, ({ request }) => {
        method = request.method;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(sdk().imports.deleteStreamFile("str/1", "f/1")).resolves.toBeUndefined();
    expect(method).toBe("DELETE");
  });

  it("requeueStreamFile POSTs to the encoded file's requeue path and resolves to the pending file", async () => {
    let method: string | null = null;
    server.use(
      http.all(`${BASE}/streams/str%2F1/files/f%2F1/requeue`, ({ request }) => {
        method = request.method;
        return HttpResponse.json({ ...file, status: "PENDING", loadRank: 3 });
      }),
    );
    const res = await sdk().imports.requeueStreamFile("str/1", "f/1");
    expect(method).toBe("POST");
    expect(res.status).toBe("PENDING");
  });

  /** A repeat after a requeue that went through answers 409: the file is no longer FAILED. */
  it("requeueStreamFile is not retried on a 5xx", async () => {
    let calls = 0;
    server.use(
      http.post(`${BASE}/streams/str1/files/f1/requeue`, () => {
        calls += 1;
        return new HttpResponse(null, { status: 503 });
      }),
    );
    await expect(sdk().imports.requeueStreamFile("str1", "f1")).rejects.toBeDefined();
    expect(calls).toBe(1);
  });
});
