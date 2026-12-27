---
title: Troubleshooting
description: "Find the cause of common errors and recover from a failed apply."
order: 6
group: Guides
---

If `bloom apply` failed, check which files changed before retrying. A new run can replace the [backups](./how-apply-works.md#backups) from the failed run.

## Installation and setup

### My shell can’t find Bloom

Run `command -v bloom`. If it prints nothing or points to an old copy, check the [installation directory and PATH](./installation.md#install).

### Apply succeeds but nothing changes

Run `bloom peek -p`. Bloom skips the empty starter petal. [Link an existing file](./configuration.md#petals), make sure its mappings read the settings you changed, and reload the app if needed.

### I can’t open an invalid config

Bloom parses its config before launching the editor, so a syntax error can also stop `bloom edit`. Open `~/.config/bloom/config.json` directly in a text editor, fix the syntax, then try `bloom peek` again.

## Editor problems

### `Set VISUAL or EDITOR to an editor executable, such as nano.`

`bloom edit` found no editor to launch. Pass one with `-e`:

```sh
bloom edit -e nano
```

Or set `VISUAL` or `EDITOR` in your shell. `VISUAL` takes priority over `EDITOR`, and `-e` takes priority over both. Values may include arguments when the executable name itself is not found as a single command, for example `VISUAL="code --wait"`.

### `Editor <name> exited with code <n>.`

The editor command started but exited unsuccessfully. Check the editor name and arguments, or try a simpler editor with `bloom edit -e nano` to confirm the config itself opens.

## Config and petal problems

### `The Bloom config must define valid petals and mappings.`

Check that the config has a `petals` array and that each entry is valid. Every petal must either be completely blank (the starter template) or configured with:

- a non-blank `name`
- a non-blank `path`
- at least one mapping, each with non-blank `from` and `to` values
- `format` omitted, empty, or a non-blank string.

If you copied the starter petal to make a new one, fill in all of its required fields. See [Configuration](./configuration.md#blank-petals-and-validation).

### `Unknown format '<format>' for petal '<name>'.`

The petal's `format` is not one of `json`, `ghostty`, or `toml`. Check the spelling, or remove `format` to infer it from the file extension. See [Supported formats](./supported-formats.md).

### `Unknown extension '.<ext>' for petal '<name>'. Set its format explicitly.`

Bloom could not infer an editor from the destination extension. Add a `format` to the petal:

```json
{
    "name": "my-app",
    "path": "~/.config/my-app/settings.conf",
    "format": "json",
    "mappings": [{ "from": "font.face", "to": "fontFamily" }]
}
```

Replace `"json"` with whichever format that file actually uses.

### A petal fails with a filesystem error such as `ENOENT`

The destination file in `path` does not exist or cannot be read. Bloom edits existing config files and never creates app configs. Check the path, remember that only a leading `~` is expanded, and make sure the file exists before running `bloom apply`.

### Where is my backup?

If you are looking for the pre-apply contents of a file, check `<system temp>/bloom-<uid>/<petal-name>/previous.<extension>`. The folder comes from the petal’s name. Use the configured file’s extension or, for extensionless files, its format. Older versions used `previous.json` for every format. Check the modification time if both files exist. See [How apply works](./how-apply-works.md#backups) and [Files and environment](./files-and-environment.md).

## Mapping and dynamic path problems

### `Bloom config path '<path>' does not exist.`

A mapping's `from` path did not resolve to a value. Test the path directly:

```sh
bloom peek -q 'font.face'
```

Remember that `bloom peek -q` prints `undefined` for a missing static path, while `bloom apply` treats a missing mapping source as an error. If the path contains placeholders, make sure the referenced keys exist and contain a non-blank string or nonnegative integer.

### `Missing reference '<name>' in '<template>'.`

A `${...}` placeholder pointed at a key that is absent from the config.

### `Malformed placeholder in '<template>'.`

A placeholder is missing its key or braces, or contains a nested placeholder. Placeholders look like `${theme.palette}`; the referenced path is resolved once and may contain dots or array indexes such as `${active.names[0]}`.

### `Reference '<name>' ... must be a nonblank string or a nonnegative integer.`

The placeholder selected a boolean, object, array, `null`, negative number, fraction, or blank string. Change the config value so it points at a string key or array index.

### `Recursive interpolation through '<name>' ... is not supported.`

The selected value itself contains `${...}`. Bloom expands placeholders only once. See [Dynamic paths](./dynamic-paths.md).

### `Cannot traverse non-container value at '<path>'.` or `'<segment>' is not a valid array index.`

A JSON petal's `to` path walks through a value that is not an object or array, or uses a non-integer/negative array index. Check the existing shape of the JSON file and adjust the mapping destination.

## Format-specific problems

### `TOML cannot represent null at '<path>'.`

The value selected by a mapping is `null` or contains `null` somewhere inside it. TOML has no null value. Remove the `null` from your config, or send that value to a JSON petal instead. See [Supported formats](./supported-formats.md#toml).

### `Cannot convert the value for Ghostty setting '<key>' to text.`

Ghostty values must be a string, number, or boolean. Objects, arrays, and `null` are rejected. Pick a scalar value in your config for that mapping.

### `Ghostty setting '<key>' requires a single-line string without surrounding whitespace.` / `Invalid Ghostty setting key '<key>'.`

Ghostty values are written as single-line text with no leading or trailing whitespace. Keys cannot be empty, contain `=`, line breaks, or surrounding whitespace, or start with `#`.

### Invalid JSON, JSONC, or TOML syntax

Bloom stops while staging the petal and leaves the file untouched. Fix the syntax in the destination file (comments and trailing commas are valid in JSONC, but not every JSON-like file accepts them) and run `bloom apply` again.

## Getting more detail

- Run `bloom peek` to print the parsed config.
- Use `NO_COLOR=1` or pipe output to a file for plain text without ANSI colors.
- Before sharing output in a bug report, remove private settings, paths, and tokens. See [Contributing](./contributing.md).
