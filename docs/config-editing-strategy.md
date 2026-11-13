# Config editing strategy

## Scope

Bloom reads one main configuration and updates multiple app-specific JSON or
JSONC files. The proof of concept can keep the current `FileEditor` and
`FileContent` model, provided the write workflow treats the files as one
best-effort transaction.

The intended workflow is:

1. Read and validate the main configuration.
2. Resolve every app configuration path and reject duplicate destinations.
3. Clone and parse app configurations.
4. Compare configured fields and prepare changes in memory.
5. Back up every file that will change.
6. Apply prepared changes.
7. Restore already-written files if an apply fails.
8. Clean up temporary artifacts after all active operations settle.

## Current model

Each `FileContent` instance retains:

- parsed data used for reads, comparisons, and edits;
- an `ArrayBuffer` snapshot of the original bytes;
- a temporary copy of the original file;
- short-lived decoded or serialized strings while parsing and applying.

This design is straightforward and appropriate for a POC with a small number
of small configuration files. Its main cost is that the original content is
represented more than once. Approximate memory and temporary storage therefore
grow linearly with the total size of all loaded configurations.

Keeping JSONC comments and original formatting is not a requirement. Bloom can
parse JSONC and serialize changed documents as regular formatted JSON.

## Recommended transaction model

A production-oriented implementation should separate preparation from commit:

```ts
interface PreparedChange {
  sourcePath: string;
  backupPath?: string;
  content: JsonContent;
  applied: boolean;
}
```

### Phase 1: initialize

Create Bloom's temporary directory with recursive `mkdir`:

```ts
await mkdir(BLOOM_TEMP_PATH, { recursive: true });
```

This call is idempotent when the directory already exists. Avoid a separate
existence check because it adds a check-then-act race.

### Phase 2: discover and validate

Read the main config, validate its shape, normalize every destination path, and
reject duplicate normalized paths. Two workers must never prepare or write the
same destination concurrently.

### Phase 3: prepare

Clone, parse, compare, and modify independent app configurations concurrently.
Use bounded concurrency rather than starting an unbounded number of reads. Skip
files whose desired fields already match.

Preparation is read-only with respect to app destination files, so failures in
this phase do not require rollback.

### Phase 4: back up

Create backups for **all** changed files before applying the first change. If
any backup fails, abort without modifying a destination.

The current implementation may copy the temporary working file because it
still contains the original snapshot. A future implementation can remove the
redundant in-memory snapshot or temporary copy after profiling identifies which
representation is unnecessary.

### Phase 5: apply

Apply prepared changes sequentially and mark each successful write. Sequential
writes simplify rollback tracking and are usually fast enough because config
files are small. Concurrent application offers limited benefit while making
failure ordering and restoration harder to reason about.

For stronger single-file durability, write serialized output to a file in the
same directory, flush it when required, and atomically rename it over the
destination. This improves individual writes but does not make a multi-file
operation atomic.

### Phase 6: rollback

If an apply fails, restore successfully applied files in reverse order. Report
both the original failure and any restoration failures. Preserve a backup when
its restoration fails and include its path in the error report so recovery can
be performed manually.

Rollback remains best-effort: ordinary filesystems do not provide a transaction
that atomically commits unrelated files.

### Phase 7: cleanup

Wait for every active asynchronous operation to settle before cleanup. A
rejecting `Promise.all()` does not cancel other promises, so deleting temporary
files immediately after its rejection can race with workers that are still
using them.

Attempt every cleanup even if one deletion fails. Remove temporary working
files and backups that are no longer needed, but retain backups associated with
failed restoration.

## Concurrency guidance

Concurrency helps most during independent reads, parsing, comparison, and
backup creation. It does not reduce the CPU or memory required for each file,
and unbounded concurrency can increase peak memory, filesystem contention, and
open file descriptors.

Start with a small configurable worker limit and benchmark representative
config sets. For this POC, `Promise.all()` is acceptable when the number and
size of app configs are known to be small. Before cleanup, use
`Promise.allSettled()` or otherwise ensure all workers have stopped.

## Comparison

| Characteristic | Current POC model | Phased production model |
| --- | --- | --- |
| Implementation complexity | Low | Moderate |
| Memory use | Multiple retained representations per file | Can release or stream representations by phase |
| Small config performance | Good | Similar; orchestration overhead may dominate |
| Large config sets | Peak memory grows with every loaded file | Bounded concurrency limits peak in-flight work |
| Failure handling | Must be coordinated by the caller | Explicit prepare, backup, commit, rollback, cleanup phases |
| Multi-file atomicity | None | None; rollback is still best-effort |
| Rollback clarity | Easy to interleave incorrectly | Backups complete before commit; applied files are tracked |
| Throughput | Concurrent work is possible | Concurrent preparation plus controlled writes |
| POC suitability | Good | Usually unnecessary until scale or reliability requires it |

## Expected POC limits

The current model is unlikely to create a major roadblock for a small POC. It
should work well when configuration files are small, destinations are unique,
and failures are surfaced. The important correctness boundary is orchestration,
not the object model: finish all backups before writing, track successful
writes, restore in reverse order, and do not clean up resources still used by
active tasks.

Revisit the model if profiling shows excessive memory, configuration counts
become large or untrusted, writes need crash durability, or rollback failures
must be recoverable automatically.

## Validation and benchmarks

Tests should cover:

- no files require changes;
- duplicate normalized destinations;
- backup failure before commit;
- apply failure after one or more successful writes;
- reverse-order rollback;
- rollback failure preserving its backup;
- cleanup attempting every artifact deletion.

Benchmark total duration and peak resident memory for realistic distributions,
not only one large synthetic file. Compare sequential preparation, unbounded
concurrency, and bounded concurrency at several worker limits.

## References

- [Node.js `fsPromises.mkdir`](https://nodejs.org/api/fs.html#fspromisesmkdirpath-options)
- [MDN: `Promise.all()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)
- [MDN: `Promise.allSettled()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled)
- [Node.js: backpressuring in streams](https://nodejs.org/en/learn/modules/backpressuring-in-streams)
- [Bun file I/O](https://bun.sh/docs/api/file-io)
- [POSIX `rename`](https://pubs.opengroup.org/onlinepubs/9799919799/functions/rename.html)
