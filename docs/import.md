# Import Service

Bindings for the Emporix **Import Service** (`/importtool/{tenant}/…`): import
configurations and their streams, cron schedules, run control, and the records an
import produced.

The Management Dashboard's [Import Tool](https://developer.emporix.io/import-tool)
(released 2026-10-02) is the interface on top of this service. Creating
configurations, streams and mappings — and publishing the mappings — happens
there: the public API reads configurations and streams, and manages schedules,
runs and the file queue of a file-based stream, but has no operation that writes
a configuration or a stream.

> **Server-side only.** Every operation requires the service
> (clientCredentials) token with the `importtool.import_trigger` scope. There is
> no customer or anonymous variant — see
> [Why there is no React hook](#why-there-is-no-react-hook).

> **Preview.** Upstream marks all 30 operations as preview: the contract may
> change without a major version, and nearly every response field is optional in
> the spec. Treat run counters and statuses as possibly absent.

## Configurations and streams

```ts
const configs = await client.imports.listConfigs();
const config = await client.imports.getConfig("cfg1");

const streams = await client.imports.listStreams("cfg1");
const stream = await client.imports.getStream("str1");
```

A configuration groups one or more streams; a stream extracts from a source, maps
fields and upserts into an Emporix target type. `config.deltaEnabled` tells you
whether incremental runs are possible at all.

```ts
const { order, prereqs } = await client.imports.getStreamOrder("cfg1");
// order:   ["Categories", "Products"]      — stream NAMES, in run order
// prereqs: { Products: ["Categories"] }    — what each stream waits for
```

Read the order from `getStreamOrder` instead of deriving it from the stream
definitions: mapping transformations add dependencies that no single stream
shows, so a self-computed order can differ from the one used at run time. It
reports **names**; `triggerRun`'s `streamIds` (below) takes **ids**.

Since 2026-09-23 a stream documents `deleteConfig` — how deletes are detected in
the source and propagated to the target. `targetDeleteSubscriptionEnabled` and
`onTargetReappear` are gone from the stream type: upstream no longer reacts to
target objects deleted outside the import.

## Schedules

```ts
const schedule = await client.imports.getSchedule("cfg1");
if (schedule === null) {
  // no schedule configured — this is a 204, not a 404
}

await client.imports.setSchedule("cfg1", {
  cron: "0 0 3 * * *",        // six-field Spring expression
  timezone: "Europe/Zurich",
  enabled: true,
});

await client.imports.deleteSchedule("cfg1"); // runs only when triggered now
```

`getSchedule` resolves to `null` rather than throwing, because the service
answers an unscheduled configuration with `204 No Content`. An absent schedule is
a normal result, so it should not need a `try`/`catch`.

**`cron` has six fields, not five.** `second minute hour day-of-month month
day-of-week`. The familiar five-field `"0 * * * *"` is not «hourly» here, it is
invalid, and `setSchedule` answers `400`. That is a recent improvement: the
service used to store such an expression and then silently never fire it. A
`404` from `setSchedule` means no configuration with that id, so there is
nothing to schedule.

**`deleteSchedule` is idempotent and does not require the configuration to
exist.** Removing a schedule that is not there resolves just the same, and —
unlike `setSchedule` — the configuration need not still be around. That
asymmetry is deliberate: a schedule left behind by a deleted configuration is
precisely what needs removing, and refusing those would leave them with no way
out. It resolves to `void`, since the service answers `204`.

## Runs

```ts
const run = await client.imports.triggerRun("cfg1", { mode: "FULL" });
// mode defaults to DELTA server-side; dryRun: true maps and validates
// without writing to the target

const runs = await client.imports.listRuns("cfg1", { pageNumber: 1, pageSize: 20 });
const detail = await client.imports.getRun(run.id!);   // { run, streams }
const errors = await client.imports.listRunErrors(run.id!, { pageSize: 100 });

await client.imports.cancelRun(run.id!);                 // cooperative
await client.imports.cancelRun(run.id!, { force: true }); // hard stop
```

Since 2026-11-06 a configuration or run that does not exist answers `404` on
`triggerRun` and `retryRun`, where it used to be a `500`. A real run with nothing
to import answers `400`: every stream it starts from reads uploaded files and
none has ever had one — upload a file first ([File-based
streams](#file-based-streams)). A dry run is not refused for this, because it
reads the connection's sample file.

### Runs queue first

Since 2026-10-14 `triggerRun` and `retryRun` return the run **`QUEUED`**, not
`RUNNING`. Code that waits for `RUNNING` after a trigger has to accept `QUEUED`
too.

| Status | Meaning |
|---|---|
| `QUEUED` | waiting; nothing read yet, no per-stream progress, no `mappingVersions` |
| `RUNNING` | executing |
| `RESUMABLE` | interrupted (e.g. a service restart), resumes from its last checkpoint by itself — **not final** |

- A queued run says what it waits for in `queueWaitingFor`: `WORKER` (with an
  approximate `queuePosition`, `1` starts next), `PREVIOUS_RUN` (the
  configuration's current run) or `TENANT_LIMIT` (`maxConcurrentImports` runs
  are already executing — they wait instead of being rejected).
- **The monthly limit rejects** (since 2026-12-11). Once the tenant has used up
  `maxEntitiesPerMonth`, a real `triggerRun` and every `retryRun` answer `429`;
  see [Monthly limit and a switched-off tenant](#monthly-limit-and-a-switched-off-tenant).
- A configuration holds at most one executing and one queued run. While it has
  a run `QUEUED`, `RUNNING` or `RESUMABLE`, `triggerRun` and `retryRun` answer
  `409`.
- A scheduled run is never rejected. It queues behind the current run, and while
  a real run of the whole configuration is already queued, later scheduled
  requests fold into it: `supersededRequests` counts them, `lastRequestedAt`
  dates the latest.
- `startedAt` is when the run was **requested**; `executionStartedAt` is when it
  began executing (`null` while queued). `stats().avgRunDurationSec` measures
  from `executionStartedAt`, and `activeRuns` counts `QUEUED`, `RUNNING` and
  `RESUMABLE` — without the queued ones when filtered by `streamId`.

`cancelRun` resolves with `accepted: false` when the run is unknown or already
finished — that is a `202`, not an error. A state conflict can instead come back
as a `409`, which throws like any other error status. A `QUEUED` run is cancelled
at once, with or without `force`; a `RESUMABLE` one only with `force: true` and
otherwise answers `409`.

`triggerRun` is a POST and is **not** retried on a 5xx: a request that timed out
may already have queued a run.

```ts
await client.imports.triggerRun("cfg1", { streamIds: ["str1", "str2"] }); // a subset
```

`streamIds` runs only the listed streams, still in the computed order; omit it to
run all of them. The service rejects an empty list, a list with no stream of this
configuration, and a child stream that cannot produce data without its parent.

### Published and draft mappings

Since 2026-09-28 a run executes each stream's **published** mappings. Saved but
unpublished changes are the *draft* mappings, and they take effect only once
published — in the Import Tool, since publishing needs `importtool.import_manage`
and is not part of the public API. A dry run can check the drafts first:

```ts
const check = await client.imports.triggerRun("cfg1", {
  dryRun: true,
  mappings: "draft",   // dry-run only; "published" is the default
});
```

A real run ignores `mappings`. It fixes each stream's published mapping version
when it starts executing and reports it in `mappingVersions` (`{ streamId,
version }`; version `0` means no published mappings), so a version published
while the run is queued still applies, and one published mid-run applies from the
next run. The run `triggerRun` returns is `QUEUED` and has no `mappingVersions`
yet; read them with `getRun` once it runs. `dryRunPublished` tells you which mappings a dry run used;
a dry run of the drafts carries no `mappingVersions`.

**A run refused for unpublished mappings still resolves.**

| Situation | `triggerRun` | The run |
|---|---|---|
| one enabled stream never published, others fine | `200` | that stream `ABORTED` with a `message`, the run `PARTIAL` |
| `streamIds` names a never-published stream, or every enabled stream is one | `200` | `ABORTED`, with a `message` naming the streams; nothing read or written |

So a resolved `triggerRun` is not proof that anything ran: read the run back with
`getRun`, or follow `streamRun`, and check its final status. `retryRun` can end
`ABORTED` the same way. `ABORTED` also covers other configuration problems —
upstream names a changed target schema.

### The counters add up

Since 2026-10-28 the counters reconcile, on the run and on each of its streams:

```
recordsRead = created + updated + skipped + unresolvedParents + deleted + failed + collapsed + embedded + waiting
```

A sum over only some of them will not balance. Three need explaining:

- `collapsed` counts source rows that repeated a key **within one batch**. They
  are merged before the write, last row wins. A repeat in a later batch is
  written again and counted as created or updated, so `duplicateKeys` stays the
  signal for a feed that is not unique on its key.
- `embedded` counts child records an `EMBED` child handed to its parent, which
  wrote them inside its own instance. They are never counted as created, updated
  or skipped; when the parent turns out unchanged, failed or absent, they move to
  `skipped`, `failed` or `unresolvedParents` once the parent's pass completes.
- `waiting` (since 2026-12-11) counts records waiting for a record they
  reference that does not exist in Emporix yet — a subsidiary that comes before
  its parent legal entity in the feed, say. After all streams finish, the run
  retries them in waiting passes until a pass writes nothing more; each is then
  counted as created, updated or failed. So `waiting` is `0` on a run that
  finishes `SUCCEEDED` or `PARTIAL`, and is only non-zero while you watch a run
  or on a run that was cancelled or failed before its waiting passes (those
  records are dropped unwritten). Each stream also reports `waitingPasses`, which
  is not part of the sum.

`listRunErrors` names the cause of each failed record in `errorCode`, a plain
string rather than an enum — give any `switch` over it a default branch.
`CONFIGURATION` (something to change in the import's own setup, such as a missing
base URL or refused credentials) and `EXTERNAL_SYSTEM` (another system answered
with an error) are not faults of the import, and their `message` is a sentence
naming what to change. `REJECTED_BY_SOURCE` fails one record because of its data
— a delimited-file row whose array has more elements than
`sourceDataset.arrays.maxElements`, say — while the rest of the file is imported.
Since 2026-12-11 two more codes exist: `MISSING_REFERENCE` (a record waited
until the end of the run for a record it references, which never appeared, and
was not written) and `LINK` (both records were written, but the link between
them — a location onto its legal entity, a subsidiary onto its parent — could
not be applied).

### Run diagnostics

A run can report `SUCCEEDED` while two feed-quality counters say the source was
not clean: `duplicateKeys` (rows repeating a natural key — only the last
survives) and `unresolvedParents` (child lines with no parent to attach to).
Neither is a failure, so the affected rows are not in `listRunErrors`; these two
calls return them:

```ts
const diag = await client.imports.listRunDiagnostics(run.id!, { kind: "UNRESOLVED_PARENT" });
for (const row of diag.rows ?? []) {
  console.log(row.streamName, row.naturalKey, row.linkingField, row.linkingValue, row.waitingLines);
}

const csv = await client.imports.downloadRunDiagnosticsCsv(run.id!); // string, for a ticket
```

Since 2026-12-11 there is a third `kind`, `MISSING_REFERENCE`, and unlike the
other two it **is** a failure: a record that was not written, or a link that was
not applied, because a record it references does not exist and the run did not
write it. `waitingFor` names the missing records (`legal entity 'XCO-9'`,
several separated by semicolons). The record is counted in `failed` and also
listed by `listRunErrors` with the code `MISSING_REFERENCE`; a link is not
counted and is listed with the code `LINK`. To count these failures, count those
run errors — `failed` includes other failures, and the diagnostic rows are a
sample.

| Trap | Detail |
|---|---|
| a **sample**, not the set | `recorded` is how many rows were stored, `sampleTruncated` whether a stream hit the cap; the run's counters are the real totals for `REPEATED_KEY` and `UNRESOLVED_PARENT`, the `MISSING_REFERENCE` run errors for that kind — `rows.length` is neither |
| two `limit` defaults | 500 for the JSON call, 50 000 for the CSV (both max 50 000) |
| CSV cells may start with `'` | a value beginning with `=`, `+`, `-` or `@` is prefixed with an apostrophe so a spreadsheet does not run it as a formula — strip it when parsing |
| comment lines in the CSV | above the header, recording whether `limit` or the cap cut rows off |

### Previewing a dry run, and naming who asked

A dry run can hand back what it *would* have written — pass `sampleSize` and
read the run's `dryRunSample`:

```ts
const preview = await client.imports.triggerRun("cfg1", {
  dryRun: true,
  sampleSize: 5,            // per stream, clamped to 1–100, defaults to 25
  origin: "Dashboard",
});

for (const row of preview.dryRunSample ?? []) {
  console.log(row.stream, row.targetType, row.key, row.fields);
}
```

`dryRunSample` is absent on a normal run.

`origin` names **what** asked for the run. It exists because `trigger` only
records `MANUAL` or `SCHEDULED`, so without it a dashboard click, an integration
scenario and your own scheduler are indistinguishable in the run history. Omit
it or send a blank value and the service stores the `trigger` value instead.

> Over 40 characters, or containing control characters, is **rejected — not
> shortened**. A truncated label in an audit trail is worse than a refused
> request, so keep `origin` short and stable.

The run also carries two counters that describe the **source feed** rather than
the import: `duplicateKeys` (source rows repeating a key already imported in the
run — only the last survives, so differing repeats lose data) and
`unresolvedParents` (child records whose parent was not found, distinct from
`skipped`, which means already up to date). A run can report `SUCCEEDED` with
both non-zero, which is exactly why they are worth reading — the loss is
invisible in the pass/fail counters. `stats()` carries the same picture per
stream in its `sourceIssues` array.

> `sections` is a **comma-separated string**, and its documented values are
> `TOTALS`, `STREAMS`, `ERRORS`, `CHANGES` — `sourceIssues` is not among them.
> Whether it is gated by one of those or always returned is not stated in the
> spec, so read it defensively (`stats.sourceIssues ?? []`) and pass no
> `sections` if you need it.

## File-based streams

Since 2026-10-28 a stream can read a delimited file — CSV or one of its
variants — and, per the spec vendored on 2026-11-24, an XML file; since
2026-12-11 also a JSON file (see [JSON files](#json-files)). The file must be in
the format of the stream's connection, and may be compressed as `.gz` or
`.zip`. **The upload does not check the format:** a file in another format is
queued, and the run that reads it fails the stream with `CONFIGURATION`, its
`message` naming both formats. The file goes through the stream's queue: upload
it, then trigger a run, which drains the queue.

```ts
import { readFile } from "node:fs/promises";

const limits = await client.imports.getStreamFileLimits("str1");
// { maxUploadBytes, gatewayLimited, uploadSupported }

const bytes = await readFile("vendors-2026-10-23.csv");
const queued = await client.imports.uploadStreamFile("str1", new Blob([bytes]), "vendors-2026-10-23.csv");
// queued.status === "PENDING" — nothing is imported until a run reads it
await client.imports.triggerRun("cfg1");

const queue = await client.imports.listStreamFiles("str1", { historyLimit: 20 });
// queue.pending in load order, queue.history newest first,
// queue.lastProcessed the newest imported file (or null)
await client.imports.setStreamFileOrder("str1", ["c56a4180-…", "9b1deb4d-…"]); // every waiting id
await client.imports.deleteStreamFile("str1", "9b1deb4d-…");

// A FAILED file goes back to the end of the queue with the content the service holds
await client.imports.requeueStreamFile("str1", "1b4e28ba-…");
```

- **The content is the identity.** The service recognises a file by the SHA-256
  of its bytes, whatever its name. Uploading bytes the stream already imported
  or queued answers `409`; a file that `FAILED` before is accepted again,
  because the usual reason is that it was fixed.
- **A failed file does not need a new upload** (since 2026-11-06).
  `requeueStreamFile` puts it back at the end of the queue, `PENDING`, and the
  next run reads the stored content — useful after fixing a mapping. Only a
  `FAILED` file qualifies: a file imported with some records failing is
  `PROCESSED`, and `retryRun` is the way to retry those records. On a `SNAPSHOT`
  stream a failed file can no longer be queued once a newer file arrived, because
  the older snapshot would be imported over newer data.
- **`lastProcessed` is the newest imported file**, returned whatever
  `historyLimit` is. On a snapshot stream, a run with no file waiting reads that
  file again. When a run finds nothing waiting, the stream's `message` starts with
  `No file was waiting, so nothing was imported` and, if the latest file failed,
  names it.
- **`fileName` is required.** The service displays it and infers the compression
  from it, and a bare `Blob` would otherwise arrive named «blob».
- **`fileMode` on the stream says what one file means.** `SNAPSHOT`, the
  default: each file is the whole picture, so only the newest queued file is
  read, and a record missing from it is not deleted. `INCREMENTAL`: each file is
  a change set, every queued file is read in load order, and a later file wins on
  a key an earlier one also carries — which is what `setStreamFileOrder` is for.
- **Reordering takes the whole waiting set**, not one file to move. A partial
  list answers `400`, and a queue the response cannot list in full
  (`pendingTruncated`, more than 2000 files) cannot be reordered.
- **Only a waiting file can be removed.** An imported file stays in the history
  on purpose: removing it would make the same bytes importable again.
- **While the job has a run in flight**, reordering and removing answer `409`,
  and so does an upload that would replace bytes the stream already holds. A
  file the stream has not seen before is accepted at any time.
- **A retry re-reads the same bytes.** A run's stream records `filesRead` and
  their `fileNames`, and `retryRun` reads exactly those files, even when a newer
  one arrived since.
- **An upload is not retried on a 5xx.** One that timed out may have been
  queued, and sending it again then answers `409`. Read `listStreamFiles`
  instead.

| Call | Status | Meaning |
|---|---|---|
| `uploadStreamFile` | `400` | no file was sent |
| `uploadStreamFile` | `409` | the bytes are already imported or queued, the stream does not read files, or a run in flight uses the bytes this upload would replace |
| `uploadStreamFile` | `413` | over `maxUploadBytes`; with `gatewayLimited`, the gateway answers with its own error body. Publish the file at an HTTP(S) URL and set it as the connection's file URL instead |
| `uploadStreamFile` | `503` | uploading is not configured in this environment |
| `setStreamFileOrder` | `400` | the list is not exactly the set of waiting files |
| `setStreamFileOrder` | `409` | a run in flight, or a queue too long to reorder in one request |
| `deleteStreamFile` | `409` | the file is no longer waiting, or a run in flight |
| `requeueStreamFile` | `409` | the file has not failed, its stored content is gone, it is not this stream's file, a newer file arrived on a snapshot stream, or a run in flight |
| `requeueStreamFile` | — | not retried on a 5xx: a requeue that went through leaves the file `PENDING`, and a repeat answers `409` |

### XML files

A stream whose connection reads XML takes its file settings from
`sourceDataset`, like a CSV stream, but a different subset applies:
`nullLiterals`, `trimValues`, `compression` and `maxColumns` (for XML, the
number of elements and attributes one record may have), plus two XML-only
properties:

- **`recordsPath`** — the element that repeats once per record: a dotted path
  below the root (`CD` for `<CATALOG><CD>`, `channel.item` for RSS) or an
  absolute path naming the root (`/CATALOG/CD`). A path naming only the root
  (`/Invoice`) reads the whole document as one record. Empty means «detect it per
  file»; a stream created in the Import Tool stores the detected path.
- **`repeatingElements`** — element paths, relative to the record, that are
  always read as a list, even when a record holds only one of them.

Field names follow the XML responses of an HTTP source: child elements by dotted
path (`Item.Name`), attributes like child elements
(`LineExtensionAmount.currencyID`), the text of an element that also has
attributes as `_text`, and repeated elements under their name plus `[]`
(`AllowanceCharge[]`). Namespace prefixes are dropped.

How XML fails:

| Situation | Result |
|---|---|
| The file is not well-formed | the stream fails with `CONFIGURATION`; `message` names the file, line and column. The file goes to `FAILED` |
| `recordsPath` matches nothing, while another element repeats | the stream fails with `CONFIGURATION`; `message` names the element that repeats |
| `recordsPath` matches nothing, and nothing else repeats | the file yields no records — no error |
| A record has more elements and attributes than `maxColumns` | only that record fails, with `REJECTED_BY_SOURCE`; the rest of the file is imported |

The SDK needs no change for this: `sourceDataset` is typed from the spec, and
`uploadStreamFile` sends the bytes as they are. Not verified against a live
tenant.

### JSON files

Since 2026-12-11 a stream whose connection reads JSON takes one JSON document,
or one JSON object per line (JSON Lines), recognised from the content. From
`sourceDataset`, `nullLiterals`, `trimValues`, `compression` and `maxColumns`
apply; `charset` does not (the file is read as UTF-8, UTF-16 or UTF-32, detected
from its first bytes). Where the records are is set by exactly one of:

- **`recordsPath`** — the dotted path to the list of records, written as for an
  HTTP source's JSON response (`data.orders`; a leading `$.` is ignored). A path
  to an object reads that object as one record.
- **`recordsAtRoot: true`** — the file itself: a list gives one record per
  entry, an object one record, JSON Lines one record per line.

Fields are named as for an HTTP source's JSON response: `customer.address.city`,
`tags[]`, `lines[].sku`. A file may nest at most 200 levels deep.

| Situation | Result |
|---|---|
| neither `recordsPath` nor `recordsAtRoot` | the stream fails with `CONFIGURATION` |
| `recordsPath` set, and the file is a list, JSON Lines, or several values in a row | the stream fails with `CONFIGURATION` |
| the path leads to a single value, or the file is one | the stream fails with `CONFIGURATION` |
| the path matches nothing while the file holds another list | the stream fails with `CONFIGURATION`; `message` names that list |
| the path matches nothing and no list exists, or leads to `null` | no records — no error |
| the list's entries (or its first 1,000) are all plain values | the stream fails with `CONFIGURATION` |
| one entry is not an object; a JSON Lines line is invalid, not an object, holds several values or exceeds 16,777,216 characters; a record exceeds `maxColumns` | only that record fails, with `REJECTED_BY_SOURCE` |

### JSON inside a field: `jsonColumns`

Since 2026-12-11 a stream lists in `jsonColumns` the source fields whose
**text** holds JSON — a CSV column, an XML element, a string field of a JSON file
or HTTP response, a Celonis column; inside a list, name it with the list
(`lines[].payload`). Their contents become fields named like a JSON file's: an
`attributes` column holding `{"color":"red","variants":[{"sku":"A-1"}]}` yields
`attributes.color` and `attributes.variants[].sku`, which can be mapped (and, if
single-valued, be the key). The original field is kept; an existing field wins
over an expanded one of the same name. Invalid JSON, more than one value, over
10,000,000 characters, nesting deeper than 200, or more than 10,000 added values
fails that record alone with `REJECTED_BY_SOURCE`.

`jsonColumns` belongs to the stream's **draft** mappings: it is saved and
published with them in the Import Tool, a stream update does not change it, a
real run uses the published list and a dry run of the drafts this one. Read it
from `getStream`; nothing in the SDK writes it. Not verified against a live
tenant.

## Customer and Client Management targets

Since 2026-12-11 a stream's `targetWriter` can also be `emporix.customer`,
`emporix.customerAddress`, `emporix.legalEntity`, `emporix.location` or
`emporix.contactAssignment`. These, like `emporix.product` and
`emporix.category`, work only in `STANDALONE` and `FAN_OUT` streams. References
go by `customerId` and `legalEntityId`; a `FAN_OUT` stream fills an unmapped
`customerId` from a customer parent stream and a location's `legalEntityId`
from a legal-entity parent stream (a contact assignment's `legalEntityId` must
always be mapped).

| `targetWriter` | `writeStrategy` | `targetOptions` |
|---|---|---|
| `emporix.customer` | `PATCH` | `matchField`: `EMAIL` (default, by `contactEmail`) or `ID` (by customer number); `sendPasswordReset` (default `false`) for new customers without a password hash |
| `emporix.customerAddress` | `PATCH` | — |
| `emporix.legalEntity` | `MERGE_PUT` | `whenParentMissing`: `HOLD` (default; the subsidiary waits, then fails `MISSING_REFERENCE`) or `CREATE_THEN_LINK` (created as a company at once, linked when the parent arrives, else the link fails `LINK`) |
| `emporix.location` | `REPLACE_PUT` | — |
| `emporix.contactAssignment` | `REPLACE_PUT` | — |

`targetWriter` is a string and `targetOptions` an open record in the spec, so
the SDK needed no change. Not
verified against a live tenant.

## Streaming a run

```ts
for await (const ev of client.imports.streamRun(runId)) {
  switch (ev.type) {
    case "snapshot":
      console.log(ev.run?.status, ev.streams.length);
      break;
    case "stream":
      console.log(ev.stream.streamName, ev.stream.recordsRead);
      break;
    case "run":
      console.log("finished:", ev.run.status);
      break;
    case "unknown":
      console.warn("unmodelled event", ev.event, ev.data);
      break;
  }
}
```

The service sends an initial `snapshot`, a `stream` event per processed batch,
and a final `run` event when the run finishes. `streamRun` maps each frame onto a
discriminated union; `ev.streams` is always an array, never `undefined`.

The fourth arm exists because the service is in preview. A new event name, an
unparseable payload or a payload that is not a JSON object arrives as
`{ type: "unknown", event, data }` instead of throwing — one bad frame must not
abort a run you are watching, and must not disappear silently either.

Two properties inherited from the SDK's SSE transport:

- **No re-auth.** A `401` while opening the stream throws instead of minting a
  fresh token and retrying once. A long-lived consumer should be ready to
  re-open, or fall back to polling `getRun`.
- **No read budget.** Only time-to-headers is bounded. Breaking out of the
  `for await` aborts the underlying request.

## Imported records

```ts
const types = await client.imports.listDataTypes();

const page = await client.imports.searchRecords({
  type: types[0]!,
  search: "SKU-",          // substring match on the natural key only
  outcome: "UPSERTED",
  pageSize: 100,
});

const byStream = await client.imports.searchStreamRecords("str1", { outcome: "FAILED" });
```

`search` is **not** the Emporix query language — no field selectors, no
comparisons, no boolean logic. It is a case-insensitive substring match on the
record's natural key.

Mind one upstream asymmetry: the `outcome` **filter** is a closed enum
(`UPSERTED`, `DELETED`, `DELETED_TARGET`, `FAILED`, `DRY_RUN`), but
`ImportedRecord.outcome` is a free string in the spec and its documented example
value (`UPDATED`) is not in that enum. Give any `switch` over a record's
`outcome` a default branch.

## Analytics and retrying failures

Added upstream on 2026-08-26, all on the same `importtool.import_trigger` scope as
the rest of this surface.

```ts
// Aggregated analytics. `sections` decides what the service computes, so name
// what you render — asking for everything on a long history is the expensive call.
const stats = await client.imports.stats({ configId: "cfg1", granularity: "DAY" });

// The dashboard view: configurations with their runs grouped under them.
const groups = await client.imports.listJobGroups();

// The error rates above which a stream counts as degraded or failing in `stats`.
const thresholds = await client.imports.getHealthThresholds();

// Limits and current consumption.
const license = await client.imports.getLicense();
```

**A retry is a new run, not a mutation of the old one.**

```ts
const retried = await client.imports.retryRun(failed.id!);
// retried.id !== failed.id, and retried.retry === true
for await (const ev of client.imports.streamRun(retried.id!)) {
  // follow it exactly as you would a triggered run
}
```

`retryRun` re-processes only the records that failed. Like `triggerRun` it is
**not** retried on a 5xx: a POST that timed out may already have queued the retry.

Reading the thresholds is all this service covers — changing them needs
`importtool.import_manage`, which is outside the scope this surface is built on.

### Monthly limit and a switched-off tenant

Since 2026-12-11 `getLicense()` also reports `maxEntitiesPerMonth` — the records
real runs may create or update per calendar month (UTC), across every
configuration; `0` means no limit — and the month's `monthlyUsage`:

```ts
const { maxEntitiesPerMonth, monthlyUsage, enabled } = await client.imports.getLicense();
// monthlyUsage: { month: "2026-12", used, limit, remaining, percentUsed, exhausted, resetsAt }
// remaining and percentUsed are null when there is no limit
```

Skipped-as-unchanged records, failed writes and deletions do not count. While
`exhausted` is `true`, a real `triggerRun` and every `retryRun` answer **`429`**,
which throws an `EmporixError` with `status === 429`; its `message` says when the
limit starts again. A dry run, and a run that only deletes records, are still
accepted. The SDK does **not** retry it — these are POSTs, and the limit resets
at `resetsAt`, not in seconds. A run that uses up the limit part-way skips the
rest and finishes `PARTIAL`; a run queued before the limit ran out and started
after finishes `ABORTED`.

`enabled: false` means the Import Service is switched off for the tenant: every
other call answers `403` and no scheduled run starts. That `403` is an
`EmporixForbiddenError` whose `body.details` holds an entry with
`field: "importToolDisabled"` — check for it before you go looking for a missing
scope. `getLicense` itself still answers.

```ts
import { EmporixError } from "@viu/emporix-sdk";

try {
  await client.imports.triggerRun("cfg1");
} catch (e) {
  if (e instanceof EmporixError && e.status === 429) {
    const { monthlyUsage } = await client.imports.getLicense();
    console.warn("monthly import limit used up until", monthlyUsage?.resetsAt);
  } else throw e;
}
```

Not verified against a live tenant.

## Pagination

`listRuns`, `listRunErrors`, `searchRecords` and `searchStreamRecords` return
`ImportPage<T>` — the usual [`PaginatedItems<T>`](./pagination.md) plus the
totals this API reports:

```ts
type ImportPage<T> = PaginatedItems<T> & { totalElements: number; totalPages: number };
```

Two things are specific to this service:

- **`hasNextPage` is exact here.** Everywhere else in the SDK it is a guess
  (`items.length === pageSize`); this API reports `totalPages`, so a full page
  that happens to be the last one is correctly reported as `hasNextPage: false`.
- **`pageNumber` / `pageSize` echo what the service used**, not what you asked
  for. It clamps `size`, and reporting the requested value would misdescribe the
  page you actually received.

The facade is one-based like the rest of the SDK and sends `page = pageNumber - 1`
on the wire. An `ImportPage` is assignable to `PaginatedItems`, so `iterateAll`
consumes it unchanged:

```ts
import { iterateAll } from "@viu/emporix-sdk";

for await (const err of iterateAll((pageNumber) =>
  client.imports.listRunErrors(runId, { pageNumber, pageSize: 100 }),
)) {
  // every error of the run
}
```

## Using it from Next.js

There is no separate binding in `@viu/emporix-sdk-next` — a service client needs
no per-service registration. Build one with the credential set that carries the
import scope and call `client.imports` on it:

```ts
// lib/emporix-service.ts
import { getEmporixServiceClient } from "@viu/emporix-sdk-next/service";

export const service = getEmporixServiceClient({
  credentials: {
    importer: {
      clientId: process.env.EMPORIX_IMPORTER_ID!,
      secret: process.env.EMPORIX_IMPORTER_SECRET!,
      scope: "importtool.import_trigger",
    },
  },
});
```

`emporixTags` has nothing to add either: cache tags cover catalog reads
(product, category, price, availability, site), and an import run is not a
cacheable read. Re-validate the catalog tags after a run that wrote products.

A Route Handler that re-emits the run stream to the browser is in the
[next package README](../packages/next/README.md#streaming-an-import-run-to-the-browser).

## Why there is no React hook

`@viu/emporix-sdk-react` ships no hooks for this service, and that is a decision
rather than a gap. Every operation needs client-credentials with the
`importtool.import_trigger` scope; `EmporixProvider` is configured with a public
storefront client id. A hook would therefore require a secret in the browser
bundle, which is the one thing the package must not make easy.

The supported path is a server route: a Next Route Handler or Server Action using
the `/service` entry above, with your own authorisation in front of it. The
browser talks to your route, never to Emporix.

## What is not verified against a live tenant

The URLs, methods, query parameters, request bodies and auth kind are pinned by
unit tests. The **response shapes** are taken from the spec and have not been seen
on the wire: the operations need a service account with the
`importtool.import_trigger` scope, this repo has no such credentials, and every
endpoint is preview. If a field arrives differently than typed here, the spec was
the thing that was wrong — open an issue with the observed payload.

Three behaviours on this page come from the spec's prose rather than from an
observation, and are worth confirming the first time you exercise them against a
real tenant: that `deleteSchedule` really does accept a configuration that no
longer exists, that `origin` is refused rather than truncated past 40
characters, and which `sections` value (if any) gates `sourceIssues`. The same
goes for `getStreamOrder`, the diagnostics calls and `streamIds` (2026-09-14 /
2026-09-23): wired to the spec, never seen on the wire. And for the published
mappings (2026-09-28): `mappings`, `mappingVersions`, `dryRunPublished` and the
`200` that comes back for a run the service then aborts. And for the file queue
(2026-10-28): the five file calls, the multipart upload — upstream does not
state which `Content-Type` the file part should carry, so the SDK sends the
`Blob`'s own — and the reconciled counters. And for `requeueStreamFile`,
`lastProcessed` and the `404` / `400` of `triggerRun` and `retryRun`
(2026-11-06).

All methods take an optional trailing `auth` argument (default: the `"backend"`
service credential set).
