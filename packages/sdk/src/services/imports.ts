import type { ClientContext } from "../core/context";
import type { AuthContext } from "../core/auth";
import type { SseEvent } from "../core/sse";
import type { Page } from "../generated/import-service";
import type {
  ImportCancelResult,
  ImportConfig,
  ImportHealthThresholds,
  ImportJobGroup,
  ImportLicense,
  ImportStats,
  ImportStatsQuery,
  ImportErrorRecord,
  ImportFile,
  ImportFileQueue,
  ImportFileUploadLimits,
  ImportPage,
  ImportRecordOutcome,
  ImportRun,
  ImportRunDetail,
  ImportRunEvent,
  ImportRunDiagnostics,
  ImportRunDiagnosticsQuery,
  ImportRunInput,
  ImportRunStream,
  ImportSchedule,
  ImportStream,
  ImportStreamOrder,
  ImportedRecord,
} from "./imports-types";

export type {
  ImportCancelResult,
  ImportConfig,
  ImportDiagnosticKind,
  ImportDiagnosticRecord,
  ImportErrorRecord,
  ImportFile,
  ImportFileQueue,
  ImportFileStatus,
  ImportFileUploadLimits,
  ImportHealthThresholds,
  ImportJobGroup,
  ImportLicense,
  ImportPage,
  ImportRecordOutcome,
  ImportRun,
  ImportRunDetail,
  ImportRunDiagnostics,
  ImportRunDiagnosticsQuery,
  ImportRunEvent,
  ImportRunInput,
  ImportRunMode,
  ImportRunStatus,
  ImportRunStream,
  ImportSchedule,
  ImportStats,
  ImportStatsQuery,
  ImportStream,
  ImportStreamOrder,
  ImportedRecord,
} from "./imports-types";

const SERVICE: AuthContext = { kind: "service" };
const DEFAULT_PAGE_SIZE = 50;

/** One-based paging options, shared by every paginated import endpoint. */
export interface ImportPageOptions {
  /** One-based page number. Default `1`. */
  pageNumber?: number;
  /** Page size. Default `50`. The service may clamp this — the result echoes what it used. */
  pageSize?: number;
}

/** Options for {@link ImportService.searchRecords}. `type` is required. */
export interface SearchImportedRecordsOptions extends ImportPageOptions {
  /** The target type to search, one of {@link ImportService.listDataTypes}. */
  type: string;
  /**
   * Case-insensitive substring match on the record's natural key. This is NOT
   * the Emporix query language — `field:value`, comparisons and boolean logic
   * are not supported here.
   */
  search?: string;
  /** Filter by import outcome. Omit for records of all outcomes. */
  outcome?: ImportRecordOutcome;
}

/** Options for {@link ImportService.searchStreamRecords}. */
export type SearchStreamRecordsOptions = Omit<SearchImportedRecordsOptions, "type">;

/** The wire shape of a paginated import response. */
type WirePage<T> = Page & { content?: T[] };

function pageArgs(opts: ImportPageOptions): { pageNumber: number; pageSize: number } {
  return { pageNumber: opts.pageNumber ?? 1, pageSize: opts.pageSize ?? DEFAULT_PAGE_SIZE };
}

/**
 * Spring page → {@link ImportPage}. `pageNumber` / `pageSize` prefer the
 * server's echo over what was requested, because the service clamps `size`;
 * reporting the requested value would misdescribe the page you actually got.
 */
function toPage<T>(
  wire: WirePage<T>,
  requested: { pageNumber: number; pageSize: number },
): ImportPage<T> {
  const totalPages = wire.totalPages ?? 0;
  const pageNumber = (wire.number ?? requested.pageNumber - 1) + 1;
  return {
    items: wire.content ?? [],
    pageNumber,
    pageSize: wire.size ?? requested.pageSize,
    hasNextPage: pageNumber < totalPages,
    totalElements: wire.totalElements ?? 0,
    totalPages,
  };
}

/**
 * One SSE frame → one typed event. Anything unparseable, non-object or under an
 * event name this SDK does not model becomes `unknown` instead of throwing: a
 * preview service is allowed to grow event types, and a run in flight must not
 * die because of one frame we cannot read.
 */
function toRunEvent(ev: SseEvent): ImportRunEvent {
  let payload: unknown;
  try {
    payload = JSON.parse(ev.data);
  } catch {
    return { type: "unknown", event: ev.event, data: ev.data };
  }
  if (typeof payload !== "object" || payload === null) {
    return { type: "unknown", event: ev.event, data: ev.data };
  }
  switch (ev.event) {
    case "snapshot": {
      const detail = payload as ImportRunDetail;
      return { type: "snapshot", run: detail.run, streams: detail.streams ?? [] };
    }
    case "stream":
      return { type: "stream", stream: payload as ImportRunStream };
    case "run":
      return { type: "run", run: payload as ImportRun };
    default:
      return { type: "unknown", event: ev.event, data: ev.data };
  }
}

/**
 * Emporix Import Service (`/importtool/{tenant}/…`): import configurations,
 * their streams and schedules, run control, and the records an import produced.
 *
 * **Service-account only.** Every operation requires the
 * `importtool.import_trigger` scope on the client credentials, and the service
 * has no customer or anonymous variant — which is why `@viu/emporix-sdk-react`
 * ships no hooks for it. Call it from a server (Node, a Next Route Handler or
 * Server Action), never from a browser bundle.
 *
 * **Paging is one-based here, zero-based on the wire.** The facade takes
 * `pageNumber` starting at 1 and sends `page = pageNumber - 1`, matching the
 * rest of the SDK.
 *
 * **Upstream marks every operation as preview**: the contract may change without
 * a major version bump, and nearly every response field is optional in the spec.
 * Treat run counters and status as possibly absent.
 */
export class ImportService {
  static readonly channel = "import" as const;

  constructor(private readonly ctx: ClientContext) {}

  private base(): string {
    return `/importtool/${this.ctx.tenant}`;
  }

  /** List every import configuration of the tenant. */
  async listConfigs(auth: AuthContext = SERVICE): Promise<ImportConfig[]> {
    return this.ctx.http.request<ImportConfig[]>({
      method: "GET",
      path: `${this.base()}/configs`,
      auth,
    });
  }

  /** Fetch one configuration by id. */
  async getConfig(id: string, auth: AuthContext = SERVICE): Promise<ImportConfig> {
    return this.ctx.http.request<ImportConfig>({
      method: "GET",
      path: `${this.base()}/configs/${encodeURIComponent(id)}`,
      auth,
    });
  }

  /** List the streams of one configuration. */
  async listStreams(configId: string, auth: AuthContext = SERVICE): Promise<ImportStream[]> {
    return this.ctx.http.request<ImportStream[]>({
      method: "GET",
      path: `${this.base()}/configs/${encodeURIComponent(configId)}/streams`,
      auth,
    });
  }

  /** Fetch one stream by id. */
  async getStream(id: string, auth: AuthContext = SERVICE): Promise<ImportStream> {
    return this.ctx.http.request<ImportStream>({
      method: "GET",
      path: `${this.base()}/streams/${encodeURIComponent(id)}`,
      auth,
    });
  }

  /**
   * The order in which a configuration's streams run, and the dependencies
   * behind it. Read it here instead of deriving it from the stream definitions:
   * mapping transformations add dependencies that no single stream shows, so a
   * self-computed order can differ from the one used at run time.
   *
   * The result lists stream **names**, while {@link triggerRun}'s `streamIds`
   * takes stream **ids** — map through {@link listStreams} before passing a
   * subset back.
   */
  async getStreamOrder(configId: string, auth: AuthContext = SERVICE): Promise<ImportStreamOrder> {
    return this.ctx.http.request<ImportStreamOrder>({
      method: "GET",
      path: `${this.base()}/configs/${encodeURIComponent(configId)}/stream-order`,
      auth,
    });
  }

  /**
   * Fetch a configuration's schedule. Resolves to `null` when none is
   * configured — the service answers `204`, not `404`, so an absent schedule is
   * a normal result rather than an error.
   */
  async getSchedule(
    configId: string,
    auth: AuthContext = SERVICE,
  ): Promise<ImportSchedule | null> {
    const res = await this.ctx.http.request<ImportSchedule | undefined>({
      method: "GET",
      path: `${this.base()}/configs/${encodeURIComponent(configId)}/schedule`,
      auth,
    });
    return res ?? null;
  }

  /**
   * Create or replace a configuration's schedule.
   *
   * **`cron` is a six-field Spring expression** (`second minute hour
   * day-of-month month day-of-week`). The familiar five-field `"0 * * * *"` is
   * not «hourly» here, it is invalid, and the service answers `400` rather than
   * storing it — which it used to do, leaving a schedule that silently never
   * fired.
   *
   * A `404` means no configuration with that id, so there is nothing to
   * schedule. Use {@link deleteSchedule} to clear a schedule that outlived its
   * configuration.
   */
  async setSchedule(
    configId: string,
    input: ImportSchedule,
    auth: AuthContext = SERVICE,
  ): Promise<ImportSchedule> {
    return this.ctx.http.request<ImportSchedule>({
      method: "PUT",
      path: `${this.base()}/configs/${encodeURIComponent(configId)}/schedule`,
      body: input,
      auth,
    });
  }

  /**
   * Remove a configuration's schedule. It then runs only when triggered.
   *
   * **Idempotent, and deliberately not gated on the configuration existing.**
   * Removing a schedule that is not there also resolves — and unlike
   * {@link setSchedule}, this does not require the configuration to exist. That
   * is the point: a schedule left behind by a deleted configuration is exactly
   * what needs removing, so refusing those would leave them with no way out.
   *
   * The service answers `204`, so this resolves to `void` rather than to the
   * removed schedule.
   */
  async deleteSchedule(configId: string, auth: AuthContext = SERVICE): Promise<void> {
    await this.ctx.http.request<void>({
      method: "DELETE",
      path: `${this.base()}/configs/${encodeURIComponent(configId)}/schedule`,
      auth,
    });
  }

  /**
   * Trigger a run. `mode` defaults to `DELTA` server-side; `dryRun: true` maps
   * and validates without writing to the target.
   *
   * **The run comes back `QUEUED`, not `RUNNING`.** It starts when a worker is
   * free, usually within moments, or after one of the tenant's runs finishes when
   * `maxConcurrentImports` are already executing — that limit queues, it does not
   * reject. A configuration holds at most one executing and one queued run: while
   * it has a run `QUEUED`, `RUNNING` or `RESUMABLE`, this call answers `409`.
   *
   * **The monthly limit does reject** (since 2026-12-11). Once the tenant has
   * used up `maxEntitiesPerMonth` (see {@link getLicense}), a real run answers
   * `429` and throws an `EmporixError` with `status: 429`, whose `message` says
   * when the limit starts again. It is not retried: the limit resets at the start
   * of the next calendar month (UTC), not in seconds. A dry run, and a run whose
   * streams only delete records, are still accepted.
   *
   * A dry run can also hand back what it *would* have written: pass
   * `sampleSize` (1–100, default 25) and read the run's `dryRunSample`. Set
   * `origin` to name what asked for the run — `trigger` only distinguishes
   * `MANUAL` from `SCHEDULED`, so without it a dashboard click and an
   * integration scenario are indistinguishable in the history. Note the service
   * **rejects** an `origin` over 40 characters instead of shortening it.
   *
   * `streamIds` runs a subset — see {@link ImportRunInput} for what is rejected,
   * and note it takes ids where {@link getStreamOrder} reports names.
   *
   * A run executes each stream's **published** mappings. Publishing needs
   * `importtool.import_manage` and is not part of the public API, so it happens
   * in the Management Dashboard's Import Tool rather than through this SDK; a dry
   * run with `mappings: "draft"` checks unpublished changes first. A stream whose
   * mappings were never published is `ABORTED` in the run details, and the run
   * finishes `PARTIAL`.
   *
   * **A refused run still resolves.** When `streamIds` names such a stream, or
   * every enabled stream is in that state, the service answers `200` with the
   * run anyway, and the run then finishes `ABORTED` with a `message` naming the
   * streams. Read it back with {@link getRun}, or follow it with
   * {@link streamRun}, before treating a resolved call as a started import.
   *
   * A configuration that does not exist answers `404` (since 2026-11-06; it used
   * to be a `500`). A real run with nothing to import answers `400`: every stream
   * it starts from reads uploaded files, and none has ever had one. Upload a file
   * with {@link uploadStreamFile} first. A dry run is not refused for this.
   *
   * Not retried on a 5xx: a POST that timed out may already have queued a run.
   *
   * @example
   * ```ts
   * // Preview the mapping without writing anything.
   * const run = await client.imports.triggerRun(configId, {
   *   dryRun: true,
   *   sampleSize: 5,
   *   origin: "Dashboard",
   * });
   * for (const row of run.dryRunSample ?? []) {
   *   console.log(row.stream, row.targetType, row.key, row.fields);
   * }
   * ```
   */
  async triggerRun(
    configId: string,
    input: ImportRunInput = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportRun> {
    return this.ctx.http.request<ImportRun>({
      method: "POST",
      path: `${this.base()}/configs/${encodeURIComponent(configId)}/runs`,
      body: input,
      auth,
    });
  }

  /** List a configuration's runs, newest first. */
  async listRuns(
    configId: string,
    opts: ImportPageOptions = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportPage<ImportRun>> {
    const args = pageArgs(opts);
    const wire = await this.ctx.http.request<WirePage<ImportRun>>({
      method: "GET",
      path: `${this.base()}/configs/${encodeURIComponent(configId)}/runs`,
      query: { page: args.pageNumber - 1, size: args.pageSize },
      auth,
    });
    return toPage(wire, args);
  }

  /** Fetch one run with its per-stream progress. */
  async getRun(runId: string, auth: AuthContext = SERVICE): Promise<ImportRunDetail> {
    return this.ctx.http.request<ImportRunDetail>({
      method: "GET",
      path: `${this.base()}/runs/${encodeURIComponent(runId)}`,
      auth,
    });
  }

  /**
   * Stream a run's progress as Server-Sent Events: an initial `snapshot`, then a
   * `stream` event per processed batch, then a final `run` event when the run
   * finishes. The iterator ends when the service closes the stream; breaking out
   * of the `for await` aborts the request.
   *
   * Two ways this differs from every other method here. It does not re-auth: a
   * `401` while opening the stream throws instead of minting a fresh token and
   * retrying once, so a long-lived consumer should be ready to re-open (or fall
   * back to polling {@link getRun}). And frames this SDK version cannot read
   * arrive as `{ type: "unknown" }` rather than throwing — see
   * {@link ImportRunEvent}.
   */
  async *streamRun(
    runId: string,
    auth: AuthContext = SERVICE,
  ): AsyncIterable<ImportRunEvent> {
    const frames = this.ctx.http.requestStream({
      method: "GET",
      path: `${this.base()}/runs/${encodeURIComponent(runId)}/events`,
      auth,
    });
    for await (const frame of frames) yield toRunEvent(frame);
  }

  /**
   * Request cancellation of a run. `force: true` hard-stops it immediately;
   * without it the run stops at the next safe point. The service answers `202`
   * with `accepted: false` when the run is unknown or already finished — that is
   * a result, not an error. A state conflict may instead come back as a `409`,
   * which does throw.
   *
   * A `QUEUED` run is cancelled at once, with or without `force`. A `RESUMABLE`
   * run stops only with `force: true`; without it the call answers `409`.
   */
  async cancelRun(
    runId: string,
    opts: { force?: boolean } = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportCancelResult> {
    const query: Record<string, string | number | undefined> = {};
    if (opts.force) query.force = "true";
    return this.ctx.http.request<ImportCancelResult>({
      method: "POST",
      path: `${this.base()}/runs/${encodeURIComponent(runId)}/cancel`,
      query,
      auth,
    });
  }

  /** List the errors recorded during a run. */
  async listRunErrors(
    runId: string,
    opts: ImportPageOptions = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportPage<ImportErrorRecord>> {
    const args = pageArgs(opts);
    const wire = await this.ctx.http.request<WirePage<ImportErrorRecord>>({
      method: "GET",
      path: `${this.base()}/runs/${encodeURIComponent(runId)}/errors`,
      query: { page: args.pageNumber - 1, size: args.pageSize },
      auth,
    });
    return toPage(wire, args);
  }

  /**
   * The rows behind a run's feed-quality counters: source rows that repeated a
   * natural key (`kind: "REPEATED_KEY"`, counted as `duplicateKeys`) and child
   * lines with no parent to attach to (`"UNRESOLVED_PARENT"`, counted as
   * `unresolvedParents`). Neither is a failure, which is why these rows are not
   * in {@link listRunErrors}.
   *
   * The third kind, `"MISSING_REFERENCE"` (since 2026-12-11), **is** a failure:
   * a record that was not written, or a link that was not applied, because a
   * record it references does not exist and the run did not write it.
   * `waitingFor` names the missing records. Such a record is counted in `failed`
   * and also appears in {@link listRunErrors} with the error code
   * `MISSING_REFERENCE`; a link is not counted and appears with the code `LINK`.
   * To count these failures, count those run errors — `failed` also counts
   * other failures.
   *
   * **A capped sample** — see {@link ImportRunDiagnostics} before reading
   * `rows.length` as the size of the problem. `limit` defaults to 500 here
   * (1–50 000); {@link downloadRunDiagnosticsCsv} defaults to 50 000.
   */
  async listRunDiagnostics(
    runId: string,
    query: ImportRunDiagnosticsQuery = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportRunDiagnostics> {
    return this.ctx.http.request<ImportRunDiagnostics>({
      method: "GET",
      path: `${this.base()}/runs/${encodeURIComponent(runId)}/diagnostics`,
      query: { ...query },
      auth,
    });
  }

  /**
   * The same rows as {@link listRunDiagnostics}, as CSV text for a spreadsheet
   * or a ticket. Comment lines above the header record whether `limit` or the
   * recording cap cut rows off, so the file keeps that context when shared on
   * its own. `limit` defaults to 50 000 here, not 500.
   *
   * Every value is quoted, and a value starting with `=`, `+`, `-` or `@` is
   * prefixed with an apostrophe so spreadsheet software does not evaluate source
   * data as a formula. Strip it if you parse the file instead of opening it.
   */
  async downloadRunDiagnosticsCsv(
    runId: string,
    query: ImportRunDiagnosticsQuery = {},
    auth: AuthContext = SERVICE,
  ): Promise<string> {
    // `request` falls back to the raw text when a body is not JSON, and a CSV
    // with a quoted multi-column header never is.
    return this.ctx.http.request<string>({
      method: "GET",
      path: `${this.base()}/runs/${encodeURIComponent(runId)}/diagnostics/csv`,
      query: { ...query },
      auth,
    });
  }

  /** List the target types that hold imported records — the valid `type` values for {@link searchRecords}. */
  async listDataTypes(auth: AuthContext = SERVICE): Promise<string[]> {
    return this.ctx.http.request<string[]>({
      method: "GET",
      path: `${this.base()}/data/types`,
      auth,
    });
  }

  /** Search imported records of one target type. */
  async searchRecords(
    opts: SearchImportedRecordsOptions,
    auth: AuthContext = SERVICE,
  ): Promise<ImportPage<ImportedRecord>> {
    const args = pageArgs(opts);
    const query: Record<string, string | number | undefined> = {
      type: opts.type,
      page: args.pageNumber - 1,
      size: args.pageSize,
    };
    if (opts.search !== undefined) query.search = opts.search;
    if (opts.outcome !== undefined) query.outcome = opts.outcome;
    const wire = await this.ctx.http.request<WirePage<ImportedRecord>>({
      method: "GET",
      path: `${this.base()}/data/records`,
      query,
      auth,
    });
    return toPage(wire, args);
  }

  /** Search the imported records produced by one stream. */
  async searchStreamRecords(
    streamId: string,
    opts: SearchStreamRecordsOptions = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportPage<ImportedRecord>> {
    const args = pageArgs(opts);
    const query: Record<string, string | number | undefined> = {
      page: args.pageNumber - 1,
      size: args.pageSize,
    };
    if (opts.search !== undefined) query.search = opts.search;
    if (opts.outcome !== undefined) query.outcome = opts.outcome;
    const wire = await this.ctx.http.request<WirePage<ImportedRecord>>({
      method: "GET",
      path: `${this.base()}/data/streams/${encodeURIComponent(streamId)}/records`,
      query,
      auth,
    });
    return toPage(wire, args);
  }

  // ─── Analytics and retry (upstream release 2026-08-26) ─────────────────────

  /**
   * Aggregated import analytics.
   *
   * Every section is optional in the response, and `sections` is what decides
   * which the service computes — asking for all of them on a tenant with a long
   * history is the expensive call, so name the ones you render.
   *
   * `from` / `to` are ISO timestamps. Omitted, the service picks its own window;
   * do not assume it is «everything».
   *
   * **Preview upstream**: the contract may change without a major bump.
   */
  async stats(
    query: ImportStatsQuery = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportStats> {
    return this.ctx.http.request<ImportStats>({
      method: "GET",
      path: `${this.base()}/stats`,
      query: { ...query },
      auth,
    });
  }

  /**
   * The dashboard's job groups: configurations with their runs grouped under
   * them.
   *
   * Named after the path rather than the summary («Retrieving job groups»)
   * because the resource lives under `/dashboard` and is shaped for that view —
   * a caller wanting plain run history wants {@link listRuns}.
   *
   * **Preview upstream**: the contract may change without a major bump.
   */
  async listJobGroups(auth: AuthContext = SERVICE): Promise<ImportJobGroup[]> {
    return this.ctx.http.request<ImportJobGroup[]>({
      method: "GET",
      path: `${this.base()}/dashboard/job-groups`,
      auth,
    });
  }

  /**
   * The tenant's health thresholds — the error rates above which a stream counts
   * as degraded or failing in {@link stats}.
   *
   * Read-only here: changing them needs `importtool.import_manage`, which this
   * service does not cover.
   *
   * **Preview upstream**: the contract may change without a major bump.
   */
  async getHealthThresholds(
    auth: AuthContext = SERVICE,
  ): Promise<ImportHealthThresholds> {
    return this.ctx.http.request<ImportHealthThresholds>({
      method: "GET",
      path: `${this.base()}/settings/health-thresholds`,
      auth,
    });
  }

  /**
   * The tenant's import limits and current consumption. `maxConcurrentImports`
   * caps executing runs only: a run beyond it waits `QUEUED` instead of being
   * rejected.
   *
   * `maxEntitiesPerMonth` (since 2026-12-11) caps the records real runs create
   * or update per calendar month (UTC), across every configuration; `0` means no
   * limit. `monthlyUsage` reports the month's `used`, `remaining` and
   * `percentUsed` (both `null` without a limit), `exhausted`, and `resetsAt`.
   * While `exhausted` is `true`, {@link triggerRun} and {@link retryRun} answer
   * `429`.
   *
   * `enabled: false` means the Import Service is switched off for the tenant:
   * every other call answers `403` with a `details` entry whose `field` is
   * `importToolDisabled`, and no scheduled run starts. This call still answers,
   * so a client can tell that `403` apart from a missing scope.
   *
   * **Preview upstream**: the contract may change without a major bump.
   */
  async getLicense(auth: AuthContext = SERVICE): Promise<ImportLicense> {
    return this.ctx.http.request<ImportLicense>({
      method: "GET",
      path: `${this.base()}/license`,
      auth,
    });
  }

  /**
   * Retry only the failed records of a finished run.
   *
   * Returns a **new** run — the retry is its own run with `retry: true`, not a
   * mutation of the original. Poll it with {@link getRun} or follow it with
   * {@link streamRun} exactly as you would a triggered run. Like one, it comes
   * back `QUEUED`, answers `409` while the configuration has a run `QUEUED`,
   * `RUNNING` or `RESUMABLE`, runs the published mappings and can finish
   * `ABORTED`. A run that does not exist answers `404`. Once the tenant has used
   * up this month's `maxEntitiesPerMonth`, it answers `429`, as a real
   * {@link triggerRun} does.
   *
   * Not retried on a 5xx, for the same reason {@link triggerRun} is not: a POST
   * that timed out may already have queued the retry.
   *
   * **Preview upstream**: the contract may change without a major bump.
   */
  async retryRun(runId: string, auth: AuthContext = SERVICE): Promise<ImportRun> {
    return this.ctx.http.request<ImportRun>({
      method: "POST",
      path: `${this.base()}/runs/${encodeURIComponent(runId)}/retry`,
      auth,
    });
  }

  // ─── File queue (upstream release 2026-10-28) ──────────────────────────────

  /**
   * A file-based stream's queue: what it still has to import, in load order,
   * and the files it already dealt with, newest first. `historyLimit` caps
   * `history` only (1–500, default 100); `pending` comes back whole up to 2000
   * files — see {@link ImportFileQueue}.
   */
  async listStreamFiles(
    streamId: string,
    opts: { historyLimit?: number } = {},
    auth: AuthContext = SERVICE,
  ): Promise<ImportFileQueue> {
    const query: Record<string, string | number | undefined> = {};
    if (opts.historyLimit !== undefined) query.historyLimit = opts.historyLimit;
    return this.ctx.http.request<ImportFileQueue>({
      method: "GET",
      path: `${this.base()}/streams/${encodeURIComponent(streamId)}/files`,
      query,
      auth,
    });
  }

  /**
   * Queue a file — CSV (or one of its variants), XML, or JSON (one document, or
   * JSON Lines; JSON since 2026-12-11) — for a file-based stream's next run,
   * optionally compressed as `.gz` or `.zip`. Nothing is imported by this call —
   * trigger a run for that.
   *
   * The file must be in the format of the stream's connection, and the upload
   * does **not** check that: a file in another format is accepted here, and the
   * run that reads it fails the stream with the error code `CONFIGURATION`.
   *
   * `fileName` is required: the service displays it and infers the compression
   * from it, and a bare `Blob` would otherwise arrive named «blob».
   *
   * The service recognises a file by the SHA-256 of its content, whatever its
   * name, and answers `409` when the stream already imported or queued those
   * bytes; a file that previously `FAILED` is accepted again. It also answers
   * `409` when the stream does not read files, or when a run in flight uses
   * bytes this upload would replace. `413`: the file is over the limit from
   * {@link getStreamFileLimits}. `503`: uploading is not configured in this
   * environment.
   *
   * Not retried on a 5xx: a request that timed out may have queued the file,
   * and sending it again would then answer `409`. Check {@link listStreamFiles}
   * instead.
   */
  async uploadStreamFile(
    streamId: string,
    file: Blob,
    fileName: string,
    auth: AuthContext = SERVICE,
  ): Promise<ImportFile> {
    const fd = new FormData();
    fd.set("file", file, fileName);
    return this.ctx.http.request<ImportFile>({
      method: "POST",
      path: `${this.base()}/streams/${encodeURIComponent(streamId)}/files`,
      body: fd,
      auth,
    });
  }

  /**
   * The largest file this environment accepts, and whether uploading is
   * available at all — check it to refuse an oversize file before sending it.
   *
   * When `gatewayLimited` is `true`, a larger file is refused by the API gateway
   * with the gateway's own `413` body, before it reaches the service. Publish
   * such a file at an HTTP(S) URL and set it as the connection's file URL
   * instead.
   */
  async getStreamFileLimits(
    streamId: string,
    auth: AuthContext = SERVICE,
  ): Promise<ImportFileUploadLimits> {
    return this.ctx.http.request<ImportFileUploadLimits>({
      method: "GET",
      path: `${this.base()}/streams/${encodeURIComponent(streamId)}/files/limits`,
      auth,
    });
  }

  /**
   * Set the order in which a stream's waiting files are read, and resolve to
   * the queue in that order. For an `INCREMENTAL` feed the order is the data: a
   * later file's values win on a key an earlier one also carries, so place an
   * older export first.
   *
   * Takes **every** waiting file's id, in load order — not a single file to
   * move. A list that is not exactly the waiting set answers `400`. `409` means
   * the job has a run in flight, or the queue is too long to reorder (the
   * queue's `pendingTruncated`).
   */
  async setStreamFileOrder(
    streamId: string,
    fileIds: string[],
    auth: AuthContext = SERVICE,
  ): Promise<ImportFile[]> {
    return this.ctx.http.request<ImportFile[]>({
      method: "PUT",
      path: `${this.base()}/streams/${encodeURIComponent(streamId)}/files/order`,
      body: fileIds,
      auth,
    });
  }

  /**
   * Remove a waiting file from the queue and delete its stored bytes.
   *
   * Only a `PENDING` file can go: a file a run has claimed or already imported
   * answers `409`, and so does any file while the job has a run in flight. An
   * imported file stays in the history on purpose — removing it would make the
   * same bytes importable again.
   */
  async deleteStreamFile(
    streamId: string,
    fileId: string,
    auth: AuthContext = SERVICE,
  ): Promise<void> {
    await this.ctx.http.request<void>({
      method: "DELETE",
      path: `${this.base()}/streams/${encodeURIComponent(streamId)}/files/${encodeURIComponent(fileId)}`,
      auth,
    });
  }

  /**
   * Put a `FAILED` file back at the end of the stream's queue, so the next run
   * reads the content the service already holds — no new upload. Use it after
   * fixing the cause of the failure, a mapping say. Resolves to the file,
   * `PENDING` again.
   *
   * Only a failed file can be queued again; `409` otherwise. A file imported with
   * some records failing is `PROCESSED`: retry those records with
   * {@link retryRun} instead. On a `SNAPSHOT` stream a failed file cannot be
   * queued again once a newer file arrived, since the older snapshot would be
   * imported over newer data — upload a corrected current file instead. `409`
   * also when the stored content is gone, and while the job has a run in flight.
   *
   * Not retried on a 5xx: if the first attempt went through, the file is no
   * longer `FAILED` and a repeat answers `409`.
   */
  async requeueStreamFile(
    streamId: string,
    fileId: string,
    auth: AuthContext = SERVICE,
  ): Promise<ImportFile> {
    return this.ctx.http.request<ImportFile>({
      method: "POST",
      path: `${this.base()}/streams/${encodeURIComponent(streamId)}/files/${encodeURIComponent(fileId)}/requeue`,
      auth,
    });
  }
}
