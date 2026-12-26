---
title: Files and environment
description: "Where Bloom keeps its config, backups, and temporary files, and which environment variables affect its behavior."
order: 9
group: Reference
---

This page collects every path and environment variable that affects Bloom at runtime.

## Config file

| What | Where |
| --- | --- |
| Bloom config | `~/.config/bloom/config.json` |
| Starter template bundled into the binary | `config/base.json` in the repo |

- The config path is fixed relative to your home directory (`os.homedir()`). Bloom does not read a custom config path from an environment variable.
- The file is parsed as JSONC, so comments and trailing commas are allowed.
- The starter template is bundled when the standalone executable is compiled from source or for a release, so the binary works without the repo present.
- `bloom edit`, `bloom peek`, and `bloom apply` seed a missing config from the template using exclusive creation, so an existing config is never overwritten and concurrent first runs do not clobber each other.
- `bloom --help`, `bloom --version`, and bare `bloom` do not create the config.
- Overrides passed to `bloom apply` are written back to this file only after every petal succeeds. Those writes preserve comments and unrelated formatting.

## Temporary files and backups

Bloom uses the operating system's temp directory (`os.tmpdir()`), then a private `bloom-<uid>/` folder owned by your user account. Run `id -u` to find your numeric user ID. Bloom refuses symlinks and directories accessible to other users.

| What | Path |
| --- | --- |
| Working directory | `<system temp>/bloom-<uid>/` |
| Temporary working copies | `<system temp>/bloom-<uid>/<petal-name>/<petal-name>.<uuid>.tmp` |
| Petal backup | `<system temp>/bloom-<uid>/<petal-name>/previous.json` |

- On Linux, system temp is usually `/tmp`; on macOS it is a per-user folder under `/var/folders/...` reported by `TMPDIR`.
- `<petal-name>` is the petal's `name` trimmed and sanitized: characters other than letters, digits, `.`, `_`, and `-` become `-`; an empty name, `.` or `..` becomes `unknown`.
- Temporary `.tmp` working copies are removed after each run, including failed runs. A killed process may leave stale files behind; they are safe to delete.
- `previous.json` backups are kept after the run and overwritten on the next apply for the same petal name. Despite the `.json` extension, backups contain the raw original bytes of the petal file, whatever its format.
- Two petals with the same `name` share a backup folder and overwrite each other's backup. Use unique petal names.

See [How apply works](./how-apply-works.md) for when each file is written.

## Installed binary

The release installer (`get.sh`) downloads a standalone executable to `${BLOOM_INSTALL_DIR:-$HOME/.local/bin}/bloom` and verifies the archive before replacing the executable.

The source installer (`./install.sh`) compiles `dist/bloom` with Bun and copies it to `${BUN_INSTALL:-$HOME/.bun}/bin/bloom`.

## Environment variables

| Variable | Used by | Effect |
| --- | --- | --- |
| `VISUAL` | `bloom edit` | Editor to open when `-e` is not passed. Takes priority over `EDITOR`. Whitespace is trimmed. |
| `EDITOR` | `bloom edit` | Fallback editor when `-e` and `VISUAL` are unset. |
| `NO_COLOR` | `bloom peek` | When set to a non-empty value, disables ANSI highlighting of peek output. |
| `TERM` | `bloom peek` | A value of `dumb` disables colors. |
| `FORCE_COLOR` | Bun runtime | Can force ANSI color support when output is not a TTY (as used in tests). |
| `HOME` | Config path, `~` expansion | Determines the home directory used to locate `~/.config/bloom/config.json` and expand leading `~` in petal paths. |
| `TMPDIR` / platform temp | Temp files and backups | Determines where the system temp directory resolves on Unix-like systems. |
| `BLOOM_INSTALL_DIR` | `get.sh` | Directory for the downloaded executable. |
| `BUN_INSTALL` | `install.sh` | Changes where the compiled binary is installed. |

`bloom peek` only emits ANSI colors when stdout is a TTY, Bun reports ANSI color support, `NO_COLOR` is not set, and `TERM` is not `dumb` (unless color is forced).

## `~` expansion in petal paths

Only a leading standalone tilde is expanded:

| Path | Expanded? |
| --- | --- |
| `~` | Yes, to your home directory |
| `~/config.json` | Yes |
| `~\config.json` | Yes |
| `/tmp/config~old.json` | No — tilde is not at the start |
| `~other/config.json` | No — named-user tilde is left as-is |

Environment variables and other shell syntax inside petal paths are not expanded; Bloom treats them as literal path text.

## Exit status

Bloom exits `0` on success. Errors print a single `Error:` line to stderr and set exit status `1`. Internal stack traces are not printed.
