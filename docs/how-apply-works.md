---
title: How apply works
description: "What happens during bloom apply: validation, staging on temporary copies, backups, symlinks, and what can fail partway through."
order: 5
group: Guides
---

`bloom apply` does more than write values in order. It resolves every mapping and stages every edit on a temporary copy before touching your real app files or their backups. This page walks through that pipeline and the guarantees it does and does not make.

## Step by step

1. **Load the config.** Bloom seeds `~/.config/bloom/config.json` if it is missing, parses it, and validates the petal list. A blank starter petal is skipped; a partially filled one stops the run.
2. **Apply command-line overrides.** Values from `-f`, `-s`, `-t`, and `-v` are written into an in-memory clone of the config first. They are not saved to disk yet.
3. **Resolve every mapping.** For each configured petal in config order, Bloom reads each `from` path (expanding `${...}` placeholders as described in [Dynamic paths](./dynamic-paths.md)) and clones the value. A missing source path or interpolation error stops the run before any app file or backup changes.
4. **Stage every petal.** For each petal, Bloom:
   - chooses an editor from `format`, or infers it from the extension of `path`;
   - resolves `~` and follows symlinks on the destination path to find the real file;
   - reads the file once into memory as a snapshot, parses it, applies all mappings in memory, and writes the result to a temporary working file in the system temp directory.
5. **Commit in config order.** For each staged petal, Bloom writes a backup of the bytes that petal started from, then writes the updated working file to the petal's destination path.
6. **Save overrides.** Only after every petal has committed does Bloom write the overridden config values back to `~/.config/bloom/config.json`.
7. **Clean up.** Temporary working copies are deleted, whether the run succeeded or failed. Backups stay behind.

## Backups

Before a petal's destination is overwritten, its previous bytes are saved to a durable backup under the system temp directory:

```text
<system temp>/bloom-<uid>/<petal-name>/previous.<extension>
```

On Linux that is usually `/tmp/bloom-<uid>/<petal-name>/previous.<extension>`; on macOS it is under `$TMPDIR/bloom-<uid>/...`. Bloom keeps the extension from the configured path. For example, `starship.toml` becomes `previous.toml` and `settings.jsonc` becomes `previous.jsonc`. An extensionless file uses the editor format, so Ghostty’s `config` becomes `previous.ghostty`.

- The backup folder is derived from the petal's `name`. Spaces and unusual characters are replaced with `-`; a blank name becomes `unknown`.
- Each `bloom apply` replaces the matching backup with the file's contents from just before that run.
- Names such as `my app` and `my-app` map to the same folder. Distinct backup extensions can coexist there. If two petals would use the same backup file, even ignoring case, `apply` names them and stops before the commit. Rename one petal to give it a distinct folder.
- Backups live in the temp directory and may be cleared by your OS. Copy anything you want to keep somewhere else.
- Pass `-f`/`-s`/`-t`/`-v` overrides only save to Bloom's config after all petals succeed; a failed apply leaves the config file untouched.

## Symlinks and shared destination files

Bloom resolves each petal's destination with `realpath` before staging, so a symlinked config (for example, one managed by a dotfiles repo) is followed to its target. When Bloom commits, it writes through the configured path, leaving the symlink itself intact.

If two petals point at the same real file — including two different symlinks to it — the second petal starts from the first petal's staged result instead of the original file. That means:

- edits chain in config order, so both petals' mappings land in the file;
- the second petal's backup captures the file after the first petal's edits;
- the first petal's backup still holds the original file.

## Failure behavior

| When it fails | What happens |
| --- | --- |
| Config is invalid or a petal is partially filled | Nothing is written to app files or backups. |
| A mapping source path is missing or a placeholder is invalid | Nothing is written to app files or backups. |
| A petal's destination file is missing, unreadable, or has invalid syntax | Nothing is written to app files or backups; earlier staged temp files are cleaned up. |
| A value is incompatible with a petal's format (for example, `null` for TOML) | Nothing is written to app files or backups. |
| An I/O error happens during the final commit (for example, a permission error on a later petal) | Earlier petals in config order may already be updated, and later ones will not be written. |

In other words, preparation is all-or-nothing, but the final commit is not transactional across files. If a commit fails partway through and some petals were already updated, the backups from that run hold the pre-apply contents for the petals that were committed.

## What Bloom does not do

- It does not create app config files that do not exist.
- It does not expand Ghostty's `config-file` includes or edit the files they point to; only the configured petal path is edited.
- It does not merge external edits made to an app config while `bloom apply` is running; it writes from the snapshot read during staging.
- It does not automatically restore backups. They are there for you to inspect or copy back by hand.

## See also

- [Commands](./commands.md) — flags and usage.
- [Supported formats](./supported-formats.md) — format-specific write behavior.
- [Files and environment](./files-and-environment.md) — where configs, backups, and temp files live.
- [Troubleshooting](./troubleshooting.md) — common error messages.
