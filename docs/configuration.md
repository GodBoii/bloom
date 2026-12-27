---
title: Configuration
description: "Set up your first app, map Bloom values to its settings, and organize palettes inline or in files."
order: 3
group: Getting started
---

Bloom reads `~/.config/bloom/config.json` as JSON with support for comments and trailing commas. Run `bloom edit` to open it — Bloom uses `-e`, then `$VISUAL`, then `$EDITOR`. If the file is missing, Bloom creates it from the bundled starter config.

## Starter config

```json
{
    "theme": {
        "palette": "",
        "variant": ""
    },
    "palettes": {},
    "font": {
        "face": "",
        "size": 13
    },
    "petals": [
        {
            "name": "",
            "path": "",
            "mappings": [],
            "format": ""
        }
    ]
}
```

## Top-level fields

The starter includes four sections. Only `petals` is required for `bloom apply`. You can add any other keys you need and use them as mapping sources.

| Field | Purpose |
| --- | --- |
| `petals` | Array of apps Bloom can edit. Required for `bloom apply`. |
| `font.face` | Font family name. Targeted by `bloom apply -f`. |
| `font.size` | Font size. Targeted by `bloom apply -s`. |
| `theme.palette` | Active palette name. Targeted by `bloom apply -t`. May be empty when no mapping needs an active palette. |
| `theme.variant` | Palette variant name. Targeted by `bloom apply -v`. |
| `palettes` | Inline palette definitions keyed by name. Printed together with external palette files by `bloom peek -t`. |

Setting a value in `font` or `theme` has no effect on an app until a mapping uses that value. Bloom doesn’t install fonts or download themes.

`theme.active` is a computed alias, or macro, for the selected entry in the combined top-level `palettes` object: `theme.active` means `palettes.${theme.palette}`. For example, when `theme.palette` is `"catppuccin"`, `theme.active.ghostty` reads the same value as `palettes.catppuccin.ghostty`. Bloom builds this alias in memory from `theme.palette` and the inline and external palette definitions. Never save `theme.active` in your config: Bloom rejects an explicitly saved `theme.active` instead of letting it shadow the computed value.

## Palettes

Keep palette definitions inline, in one file per palette, or mix both. The mapping syntax stays the same for every storage choice.

### Inline palettes

```json
{
    "theme": { "palette": "catppuccin", "variant": "regular" },
    "palettes": {
        "catppuccin": {
            "ghostty": "Catppuccin Mocha",
            "zed": { "regular": "Example Regular", "italic": "Example Italic" }
        }
    },
    "petals": [{
        "name": "ghostty",
        "path": "~/.config/ghostty/config.ghostty",
        "format": "ghostty",
        "mappings": [{ "from": "theme.active.ghostty", "to": "theme" }]
    }]
}
```

`theme.active` is a shortcut for the palette named by `theme.palette`, not an app-specific value. It is computed as `palettes.${theme.palette}`; with `theme.palette` set to `"catppuccin"` in the example, `theme.active` is the `palettes.catppuccin` object.

- `theme.active.ghostty` reads `palettes.catppuccin.ghostty`, which is `"Catppuccin Mocha"`.
- `theme.active.zed.${theme.variant}` first substitutes `theme.variant`, then reads the nested key. For `theme.variant` set to `"regular"`, it reads `palettes.catppuccin.zed.regular`.
- `palettes.${theme.palette}.ghostty` is the long form without the `theme.active` alias and reads the same value.

If a palette stores a direct app value such as `"zed": "Catppuccin Mocha"`, use `theme.active.zed` without a placeholder. The `${theme.variant}` step is only needed in the example because `zed` is a nested object keyed by variant.

Palette names are literal keys, even when they contain dots. Bloom never saves the computed `theme.active` object or copies external entries into the main config. Direct mappings such as `"from": "theme.palette"` keep working without any palette definitions or lookup.

### External palette files

To externalize a palette, move only the object inside its name to `~/.config/bloom/palettes/<name>.json`. For example, save the `catppuccin` object above as `~/.config/bloom/palettes/catppuccin.json`:

```json
{
    "ghostty": "Catppuccin Mocha",
    "zed": { "regular": "Example Regular", "italic": "Example Italic" }
}
```

Then remove the inline `catppuccin` entry from `palettes` (or remove `palettes` entirely if no inline palettes remain). The filename stem supplies the palette key, so `catppuccin.json` defines `catppuccin`. No `palettes` directory is required for inline-only use.

You can mix inline and external definitions. This config keeps `kanagawa` inline while `catppuccin.json` supplies the other palette:

```json
{
    "theme": { "palette": "kanagawa", "variant": "italic" },
    "palettes": {
        "kanagawa": {
            "ghostty": "Kanagawa Dragon",
            "zed": { "regular": "Kanagawa Dragon", "italic": "Kanagawa Dragon Italic" }
        }
    },
    "petals": [{
        "name": "ghostty",
        "path": "~/.config/ghostty/config.ghostty",
        "format": "ghostty",
        "mappings": [{ "from": "theme.active.ghostty", "to": "theme" }]
    }]
}
```

Run `bloom peek -t` to print the combined palette map from both sources. `bloom peek -q 'theme.active.ghostty'` prints `"Kanagawa Dragon"` for this selection. When you set `theme.variant` to `italic`, `bloom peek -q 'theme.active.zed.${theme.variant}'` prints `"Kanagawa Dragon Italic"`.

External palette loading follows these rules:

- `~/.config/bloom/palettes` is optional. A missing or empty directory is valid, and Bloom never creates an empty directory just to read palettes.
- Bloom reads only direct `.json` files in filename order. Non-JSON files and subdirectories are ignored.
- The filename stem is the literal palette name, so `night.v2.json` defines `night.v2`.
- Each file contains one JSON object: the palette definition itself. Comments and trailing commas are allowed, just as in `config.json`.
- Palette files are read-only to Bloom. Bloom never rewrites or copies them into `config.json`.
- A duplicate palette name across inline and external sources is rejected with both locations. Rename or remove one definition.
- A malformed palette file, a non-object value, or an unreadable file or directory is reported by path. A missing optional directory is not an error.

### Migrating from `theme.presets.palettes`

Earlier Bloom versions stored palettes under `theme.presets.palettes` and mappings used a long selector:

```json
{
    "theme": {
        "palette": "catppuccin",
        "variant": "regular",
        "presets": {
            "palettes": {
                "catppuccin": { "ghostty": "Catppuccin Mocha" }
            }
        }
    },
    "petals": [{
        "name": "ghostty",
        "path": "~/.config/ghostty/config.ghostty",
        "format": "ghostty",
        "mappings": [{
            "from": "theme.presets.palettes.${theme.palette}.ghostty",
            "to": "theme"
        }]
    }]
}
```

Move the palette definitions to top-level `palettes` (or to `~/.config/bloom/palettes/<name>.json`) and shorten the mapping path to `theme.active` (the alias for `palettes.${theme.palette}`):

```json
{
    "theme": {
        "palette": "catppuccin",
        "variant": "regular"
    },
    "palettes": {
        "catppuccin": { "ghostty": "Catppuccin Mocha" }
    },
    "petals": [{
        "name": "ghostty",
        "path": "~/.config/ghostty/config.ghostty",
        "format": "ghostty",
        "mappings": [{
            "from": "theme.active.ghostty",
            "to": "theme"
        }]
    }]
}
```

The same change applies to every selector: `theme.presets.palettes.${theme.palette}.zed.${theme.variant}` becomes `theme.active.zed.${theme.variant}`, and `theme.presets.palettes.${theme.palette}.ghostty` can become `theme.active.ghostty` or `palettes.${theme.palette}.ghostty`.

This is an explicit breaking change with actionable errors. Bloom never silently ignores `theme.presets.palettes` and never rewrites your config. Commands that resolve palettes (`peek -t`, filtered `peek`, and `apply`) reject the old layout with an error naming `theme.presets.palettes`, `palettes`, and `theme.active`, then leave every app file and config untouched. Bare `bloom peek` still prints the on-disk config, and `bloom edit` still opens the main config so you can migrate it by hand. Migration is not automatic; edit the config, save, and rerun the command.

## Petals

Each entry in `petals` links one app config file.

| Field | What it means |
| --- | --- |
| `name` | A label for the app, like `ghostty` or `starship`. Also names the backup folder, so keep names unique. |
| `path` | The config file Bloom should edit. Use `~/` to start in your home directory. |
| `format` | Optional. One of `json`, `ghostty`, or `toml`. When omitted or empty, Bloom guesses from the extension of `path`. |
| `mappings` | A non-empty list of `{ "from", "to" }` pairs: the value to read from Bloom's config and the field or key to write in the app's file. |

The destination file must already exist. Use an absolute path or a path starting with `~/` so the result doesn’t depend on which directory you run Bloom from.

Here’s a complete config for Ghostty. Change the path to match [your Ghostty config](https://ghostty.org/docs/config) and choose a font you have installed. If you already use Bloom, add just the petal to your existing `petals` array and set `font.face`.

```json
{
    "font": { "face": "JetBrains Mono", "size": 13 },
    "petals": [
        {
            "name": "ghostty",
            "path": "~/.config/ghostty/config.ghostty",
            "format": "ghostty",
            "mappings": [{ "from": "font.face", "to": "font-family" }]
        }
    ]
}
```

Here, `from` reads `font.face` from Bloom and `to` writes it to Ghostty’s `font-family`. The example leaves Ghostty’s font size alone. To sync the size too, add `{ "from": "font.size", "to": "font-size" }` to `mappings`. See [How apply works](./how-apply-works.md) for petals that share a file.

## Blank petals and validation

`bloom apply` skips a petal only when it is completely blank: `name` is `""`, `path` is `""`, `format` is missing or `""`, and `mappings` is empty. The starter petal matches this, so you can leave it in place while you add others.

Once you fill in any field, the entry becomes a configured petal and must have:

- a non-blank `name` and `path`
- `format` either omitted, `""`, or a non-blank string
- at least one mapping, each with non-blank `from` and `to` strings.

If a partially filled petal fails these rules, `bloom apply` stops with `The Bloom config must define valid petals and mappings.` and leaves every app file alone.

## Preview, then apply

Check the font and the list of files Bloom will update. With the example above, the first command prints `"JetBrains Mono"`.

```sh
bloom peek -q 'font.face'
bloom peek -p
```

For palette examples, `bloom peek -t` prints every combined palette definition. Check the values and paths look right, then update all linked apps. [Review the backup and failure behavior](./how-apply-works.md#failure-behavior) before you run this command.

```sh
bloom apply
```

You can override values on the fly too — for example, `bloom apply -f "JetBrains Mono"` resolves mappings with the new font, updates every petal, and saves the new font to Bloom's config only after every petal succeeds. Likewise, `bloom apply -t kanagawa -v italic` selects another palette and variant before resolving mappings.

## What's next

- [Dynamic paths](./dynamic-paths.md) — reuse one value across petals and select palette variants.
- [How apply works](./how-apply-works.md) — what happens during an apply and where backups live.
- [Supported formats](./supported-formats.md) — choose the right format for an app file.
- [Commands](./commands.md) — full CLI reference.
