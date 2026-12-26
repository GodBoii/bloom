---
title: Commands
description: "Every Bloom command, flag, output rule, and exit behavior — edit, peek, apply, and the global options."
order: 7
group: Reference
---

Bloom has three commands — `bloom edit`, `bloom peek`, and `bloom apply` — plus global help and version flags.

```sh
bloom <command> [options]
```

Running `bloom` with no arguments prints the same help as `bloom --help` (or `-h`); unlike the real commands, help and version output never creates a config file. `bloom <command> --help` prints help for just that command. Unknown options and extra arguments are rejected.

On a wide interactive terminal the help screen opens with Bloom's ASCII banner; when output is piped or the terminal is narrower than 60 columns, the banner is skipped and only usage is printed.

## bloom edit

```sh
bloom edit [-e <editor>]
```

Opens `~/.config/bloom/config.json` in an editor and waits for it to exit. If the config file is missing, Bloom creates it from the starter config before launching the editor.

| Option | What it does |
| --- | --- |
| `-e`, `--editor <editor>` | Use this editor instead of `VISUAL` or `EDITOR`. |

Editor selection order:

1. `-e` / `--editor`
2. `$VISUAL`
3. `$EDITOR`

If none is set, Bloom exits with an error explaining how to configure one. The value may include arguments, for example `VISUAL="code --wait"`; if the whole value is not a single executable found on `PATH`, Bloom splits it on whitespace and passes the remaining pieces as arguments. A non-zero editor exit is reported with its exit code.

```sh
bloom edit
bloom edit -e nano
VISUAL="code --wait" bloom edit
```

## bloom peek

```sh
bloom peek [-p] [-t] [-q <path>]...
```

Prints the parsed config, or selected parts of it, as pretty-printed JSON. `peek` never writes to app files and never modifies the config file. If the config file is missing, it is first seeded from the starter config.

| Option | What it prints |
| --- | --- |
| *(none)* | The entire parsed config, with comments removed because output is JSON. |
| `-p`, `--petals` | The `petals` array, including the mappings for each petal. |
| `-t`, `--themes` | The `theme.presets.palettes` object — the defined theme presets. |
| `-q <path>`, `--query <path>` | The value at a config path. May be repeated. Supports dot paths, array indexes like `petals[0].name`, and `${...}` placeholders. |

Examples:

```sh
bloom peek
bloom peek -p
bloom peek -t
bloom peek -q 'font.face'
bloom peek -q 'theme.presets.palettes.${theme.palette}.starship'
bloom peek -q 'font.face' -q 'font.size'
```

### Output rules

- Each selected value is serialized separately with `JSON.stringify(value, null, 2)`. Passing several flags or repeated `-q` options prints several JSON documents one after another.
- Selections follow the option declaration order `petals`, `themes`, `query`, regardless of the order you typed the flags. Repeated queries keep the order you gave them. For example, `bloom peek --query font --petals` prints the petals first, then the font value.
- With a static `--query`, a missing path prints `undefined` rather than failing. With placeholders, a missing reference or invalid path is an error.
- All queries are resolved before the first result is printed. If one query fails, nothing is printed.
- When stdout supports color, JSON output is highlighted with ANSI colors. Color is disabled when `NO_COLOR` is set to a non-empty value or `TERM=dumb`, and is not emitted to redirected output unless color is forced.

## bloom apply

```sh
bloom apply [-f <face>] [-s <size>] [-t <theme>] [-v <variant>]
```

Applies your config to every configured petal. Blank starter petals are skipped. Every mapping is resolved and every edit is staged before any destination or backup is touched — see [How apply works](./how-apply-works.md) for the full pipeline.

| Option | Config path | Type | What it does |
| --- | --- | --- | --- |
| `-f`, `--font <face>` | `font.face` | string | Override the font face while applying. |
| `-s`, `--size <number>` | `font.size` | number | Override the font size while applying. |
| `-t`, `--theme <name>` | `theme.palette` | string | Override the active theme palette while applying. |
| `-v`, `--variant <name>` | `theme.variant` | string | Override the theme variant while applying. |

```sh
bloom apply
bloom apply -f "JetBrains Mono"
bloom apply -t kanagawa -v dragon
```

Overrides take effect in memory before `${...}` placeholders are resolved, so mappings see the new values during this run. They are saved to `~/.config/bloom/config.json` only after every petal has updated successfully. If any mapping, staging step, or petal write fails, the config file is not updated.

## Global options

| Option | What it does |
| --- | --- |
| `--version` | Print the Bloom version (currently `0.0.3`) and exit. |
| `-h`, `--help` | Print help and exit. Works on its own or after a command name. |

## Exit behavior

- Success exits with status `0`.
- Failures print `Error: <message>` to stderr and exit with status `1` without dumping an internal stack trace.
- When a failure happens during staging, no app files or backups change. If a failure happens during the final commit, earlier petals in config order may already be updated; see [How apply works](./how-apply-works.md#failure-behavior).
