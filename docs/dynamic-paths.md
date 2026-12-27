---
title: Dynamic paths
description: "Use placeholders and palettes to select different settings for each app."
order: 4
group: Guides
---

Sometimes the same choice has a different name in different apps. Starship and Ghostty can share a palette even though one calls it `catppuccin_mocha` and the other `Catppuccin Mocha`. Use `${...}` in a mapping's `from` path to read a value from another part of your Bloom config, and use `theme.active` to read the selected palette. `theme.active` is a computed macro for `palettes.${theme.palette}`: with `theme.palette` set to `"catppuccin"`, `theme.active.ghostty` means `palettes.catppuccin.ghostty`.

## Share one theme across apps

Adjust the paths to match your existing files. Define the named [Starship palettes](https://starship.rs/config/) in `starship.toml` and check the names of your installed Ghostty themes and Zed themes. This example keeps both palettes inline and selects a variant:

```json
{
    "theme": {
        "palette": "catppuccin",
        "variant": "regular"
    },
    "palettes": {
        "catppuccin": {
            "starship": "catppuccin_mocha",
            "ghostty": "Catppuccin Mocha",
            "zed": {
                "regular": "Catppuccin Mocha",
                "italic": "Catppuccin Mocha Italic"
            }
        },
        "kanagawa": {
            "starship": "kanagawa_dragon",
            "ghostty": "Kanagawa Dragon",
            "zed": {
                "regular": "Kanagawa Dragon",
                "italic": "Kanagawa Dragon Italic"
            }
        }
    },
    "petals": [
        {
            "name": "starship",
            "path": "~/.config/starship.toml",
            "mappings": [
                { "from": "theme.active.starship", "to": "palette" }
            ]
        },
        {
            "name": "ghostty",
            "path": "~/.config/ghostty/config.ghostty",
            "format": "ghostty",
            "mappings": [
                { "from": "theme.active.ghostty", "to": "theme" }
            ]
        },
        {
            "name": "zed",
            "path": "~/.config/zed/settings.json",
            "mappings": [
                { "from": "theme.active.zed.${theme.variant}", "to": "theme" }
            ]
        }
    ]
}
```

You can also move a palette to its own file without changing any mapping. For example, save the `kanagawa` object as `~/.config/bloom/palettes/kanagawa.json`:

```json
{
    "starship": "kanagawa_dragon",
    "ghostty": "Kanagawa Dragon",
    "zed": {
        "regular": "Kanagawa Dragon",
        "italic": "Kanagawa Dragon Italic"
    }
}
```

Then remove `kanagawa` from the inline `palettes` object. The filename stem supplies the key, and mixed inline and external definitions are combined when Bloom reads the config. External files use the same JSON-with-comments and trailing-comma syntax as `config.json`, and Bloom never modifies them. See [Palettes](./configuration.md#palettes) for the full file rules, duplicate handling, and migration from `theme.presets.palettes`.

## Preview with peek

With the example saved, run these queries. Single quotes keep the shell from interpreting the placeholder.

```sh
bloom peek -q 'theme.active.starship'
bloom peek -q 'theme.active.zed.${theme.variant}'
bloom peek -t
```

The first query prints `"catppuccin_mocha"`. With `theme.variant` set to `regular`, the second prints `"Catppuccin Mocha"`. If you change `theme.variant` to `italic`, the same query prints `"Catppuccin Mocha Italic"`. `bloom peek -t` lists every palette from inline and external sources:

```json
{
    "catppuccin": {
        "starship": "catppuccin_mocha",
        "ghostty": "Catppuccin Mocha",
        "zed": {
            "regular": "Catppuccin Mocha",
            "italic": "Catppuccin Mocha Italic"
        }
    },
    "kanagawa": {
        "starship": "kanagawa_dragon",
        "ghostty": "Kanagawa Dragon",
        "zed": {
            "regular": "Kanagawa Dragon",
            "italic": "Kanagawa Dragon Italic"
        }
    }
}
```

`theme.active` is not a real key in your config; it is computed from the selected palette object in memory. The long form `palettes.${theme.palette}.ghostty` prints the same value as `theme.active.ghostty`. In the Zed petal, `theme.active.zed` returns the nested `{ "regular": ..., "italic": ... }` object, so `${theme.variant}` is needed to pick the string. If a palette stores `"zed": "Catppuccin Mocha"` directly, `theme.active.zed` is enough. Palette names are literal keys, including names with dots.

To switch all three apps and pick a variant, run `bloom apply -t kanagawa -v italic`. Bloom resolves the mappings with `kanagawa` selected and `italic` as the variant, writes `kanagawa_dragon` to Starship, `Kanagawa Dragon` to Ghostty, and `Kanagawa Dragon Italic` to Zed, then saves `theme.palette` and `theme.variant` as the active selections. The mappings and palette definitions stay the same. Running `bloom peek -q 'theme.active.zed.${theme.variant}'` afterwards prints `"Kanagawa Dragon Italic"`.

## How paths resolve

- **Static paths** use dot notation and array indexes, such as `font.face`, `themes.available[1]`, or `petals[0].name`. You can combine references and array indexes, as in `presets.${active.group}[${active.index}].${apps[0]}`.
- **`theme.active` is a computed alias.** It stands for the selected entry in top-level `palettes`, so `theme.active` means `palettes.${theme.palette}` and `theme.active.zed.${theme.variant}` means `palettes.${theme.palette}.zed.${theme.variant}`. It is built in memory for lookups and never persisted. The long form resolves to the same value; `theme.active` is simply shorter.
- **Placeholders** use `${config.path}` relative to the root of Bloom's config. The selector can itself contain dots and array indexes, like `${active.names[0]}`.
- **Selector values** must be a non-blank string or a nonnegative safe integer. Booleans, objects, arrays, `null`, fractions, negative numbers, and blank strings are rejected. Dots or brackets inside a selected name stay part of that key.
- **The final value is returned untouched.** If `presets.logos.${theme.logo}.color` selects an object, a JSON petal receives the whole object; each destination format still enforces its own value types. Values containing `${...}` text are not expanded again.
- **Placeholders are resolved once.** Nested placeholders and recursive references are errors. Bloom never evaluates expressions, reads environment variables for placeholders, or interpolates `to`, file paths, or the final value. `${process.env.HOME}` is simply a key lookup inside your config.
- **Only `from` is interpolated.** A mapping's `to` and the petal `path` are always literal.

### Key names and escapes

A selected name such as `night.v2` is treated as one key. To address a literal `${name}` key in a path, escape the dollar sign — in JSON that means writing a double backslash:

```json
{ "from": "presets.\\${name}", "to": "value" }
```

Bloom reads the key `presets`, then the literal key `${name}` inside it. This is different from `presets.${name}`, which looks up a `name` key and uses its value.

### Migrating the selector

If you used the older `theme.presets.palettes` layout, move the definitions to `palettes` or `~/.config/bloom/palettes/<name>.json` and shorten the mapping path:

- Old: `"from": "theme.presets.palettes.${theme.palette}.zed.${theme.variant}"`
- New: `"from": "theme.active.zed.${theme.variant}"` (where `theme.active` is the alias for `palettes.${theme.palette}`)

Old `theme.presets.palettes.${theme.palette}.ghostty` mappings can become `"theme.active.ghostty"` or `"palettes.${theme.palette}.ghostty"`. Bloom rejects the old layout with an actionable migration error instead of ignoring it or rewriting your config. See the [migration example](./configuration.md#migrating-from-themepresetspalettes).

## Errors

Interpolation and palette problems stop the run before any file is written. Messages include the petal name and destination, for example:

```text
Error: Petal 'ghostty', target 'theme': Missing reference 'theme.palette' in 'palettes.${theme.palette}.ghostty'.
```

Common causes are a malformed placeholder, a missing reference, a selector that resolves to an unsupported type, an expanded path that does not exist in the config, or an active palette lookup when no usable palette is selected:

- `Bloom config path 'theme.active.ghostty' does not exist.` — no palette is selected. Set `theme.palette` or define and select a palette. Direct `theme.palette` mappings do not need an active value and keep working when `theme.palette` is empty.
- `Active palette 'missing' is not defined in 'palettes'. Defined palettes: catppuccin, kanagawa.` — `theme.palette` names a palette that is not in the inline or external sources. Fix the selection, add the palette, or choose one of the listed names.
- `Duplicate palette name 'catppuccin' is defined in both ...` — the same name appears inline and in an external file. Rename or remove one definition.
- `Invalid palette file '<path>' ...` or `Cannot read palette file '<path>': ...` — fix the file syntax or permissions, or remove the broken file. A missing `~/.config/bloom/palettes` directory is fine.

Use `bloom peek -q '<path>'` to test a path or `bloom peek -t` to check the combined palettes before running `bloom apply`. See [Troubleshooting](./troubleshooting.md#palette-problems) for recovery details.

## Overrides run first

Command-line overrides such as `bloom apply -t kanagawa -v italic` are applied to the in-memory config before the effective palette view is built and placeholders are resolved. That means `theme.active` and `${theme.palette}` / `${theme.variant}` see the new selections for this run, even though the saved config is only updated after every petal succeeds. Computed `theme.active` data and external palette entries are never written back to the config file.
