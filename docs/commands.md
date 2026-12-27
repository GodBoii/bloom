---
title: Commands
description: "Look up flags, examples, output, and exit codes for edit, peek, and apply."
order: 7
group: Reference
---

Run `bloom`, `bloom -h`, or `bloom --help` for the command menu. Add `--help` after a command for its options. Help and version output leave your config untouched.

In an interactive terminal at least 60 columns wide, the menu includes an ASCII banner. In narrower terminals and pipes, Bloom omits the banner and still prints the help text.

## bloom edit

**Usage** `bloom edit [-e <editor>]`

Opens `~/.config/bloom/config.json` in an editor and waits for it to exit. If the config file is missing, Bloom creates it from the starter config before launching the editor.

| Option | What it does |
| --- | --- |
| `-e`, `--editor <editor>` | Use this editor instead of `VISUAL` or `EDITOR`. |

Editor selection order:

1. `-e` / `--editor`
2. `$VISUAL`
3. `$EDITOR`

If none is set, Bloom exits with an error explaining how to configure one. The value may include arguments, for example `VISUAL="code --wait"`; if the whole value is not a single executable found on `PATH`, Bloom splits it on whitespace and passes the remaining pieces as arguments. Bloom reports the editor’s exit code if it fails.

```sh
bloom edit
bloom edit -e nano
VISUAL="code --wait" bloom edit
```

## bloom peek

**Usage** `bloom peek [-p] [-t] [-q <path>]...`

Prints the entire config or selected values. If the config is missing, Bloom creates it from the starter template. It leaves existing config and app files alone. A successful query checks the source value only. It doesn’t validate the destination or preview changes to a file.

| Option | What it prints |
| --- | --- |
| *(none)* | The entire config as JSON. |
| `-p`, `--petals` | The `petals` array, including the mappings for each petal. |
| `-t`, `--themes` | The `theme.presets.palettes` object — the defined theme presets. |
| `-q <path>`, `--query <path>` | The value at a config path. May be repeated. Supports dot paths, array indexes like `petals[0].name`, and `${...}` placeholders. |

Examples:

```sh
bloom peek
bloom peek -p
bloom peek -t
bloom peek -q 'font.face'
bloom peek -q 'font.face' -q 'font.size'
```

For a query that uses a theme preset, see [Dynamic paths](./dynamic-paths.md#preview-with-peek).

### Output rules

- Each selected value is serialized separately with `JSON.stringify(value, null, 2)`. Passing several flags or repeated `-q` options prints several JSON documents one after another.
- Selections follow the option declaration order `petals`, `themes`, `query`, regardless of the order you typed the flags. Repeated queries keep the order you gave them. For example, `bloom peek --query font --petals` prints the petals first, then the font value.
- With a static `--query`, a missing path prints `undefined` rather than failing. With placeholders, a missing reference or invalid path is an error.
- All queries are resolved before the first result is printed. If one query fails, nothing is printed.
- When stdout supports color, JSON output is highlighted with ANSI colors. Color is disabled when `NO_COLOR` is set to a non-empty value or `TERM=dumb`, and is not emitted to redirected output unless color is forced.

## bloom apply

**Usage** `bloom apply [-f <face>] [-s <size>] [-t <theme>] [-v <variant>]`

Applies your config to every configured petal. Blank starter petals are skipped. Every mapping is resolved and every edit is staged before any destination or backup is touched — see [How apply works](./how-apply-works.md) for the full pipeline.

| Option | Config path | Type | What it does |
| --- | --- | --- | --- |
| `-f`, `--font <face>` | `font.face` | string | Override the font face while applying. |
| `-s`, `--size <number>` | `font.size` | number | Override the font size while applying. |
| `-t`, `--theme <name>` | `theme.palette` | string | Override the active theme palette while applying. |
| `-v`, `--variant <name>` | `theme.variant` | string | Override the theme variant while applying. |

Pass each override once, with a value. Use a finite number for `--size`. The current CLI can save unexpected values if an argument is missing, repeated, or invalid.

This example sets the font, applies all mappings, and saves the new font after the app files have been updated.

```sh
bloom apply -f "JetBrains Mono"
```

With the [dynamic paths example](./dynamic-paths.md), `bloom apply -t kanagawa` switches palettes. The `-t` flag means **theme** for `apply` and **list presets** for `peek`.

Overrides take effect in memory before `${...}` placeholders are resolved, so mappings see the new values during this run. They are saved to `~/.config/bloom/config.json` only after every petal has updated successfully. If any mapping, staging step, or petal write fails, the config file is not updated.

## Global options

| Option | What it does |
| --- | --- |
| `--version` | Print the Bloom version from `package.json` and exit. |
| `-h`, `--help` | Print help and exit. Works on its own or after a command name. |

## Exit behavior

- Success exits with status `0`.
- Command failures print an error to stderr and exit with status `1`. Argument errors such as an unknown option can also print usage information.
- When a failure happens during staging, no app files or backups change. If a failure happens during the final commit, earlier petals in config order may already be updated; see [How apply works](./how-apply-works.md#failure-behavior).
