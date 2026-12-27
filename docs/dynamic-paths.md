---
title: Dynamic paths
description: "Use placeholders in a source path to select different settings for each app."
order: 4
group: Guides
---

Sometimes the same choice has a different name in different apps. Starship and Ghostty can share a palette even though one calls it `catppuccin_mocha` and the other `Catppuccin Mocha`.

Use `${...}` in a mapping's `from` path to read a value from another part of your Bloom config.

## Share one theme across apps

Adjust both paths to match your existing files. Define the named [Starship palettes](https://starship.rs/config/) in `starship.toml` and check the names of your installed Ghostty themes. This example selects them by name.

```json
{
    "theme": {
        "palette": "catppuccin",
        "presets": {
            "palettes": {
                "catppuccin": { "starship": "catppuccin_mocha", "ghostty": "Catppuccin Mocha" },
                "kanagawa": { "starship": "kanagawa_dragon", "ghostty": "Kanagawa Dragon" }
            }
        }
    },
    "petals": [
        {
            "name": "starship",
            "path": "~/.config/starship.toml",
            "mappings": [
                { "from": "theme.presets.palettes.${theme.palette}.starship", "to": "palette" }
            ]
        },
        {
            "name": "ghostty",
            "path": "~/.config/ghostty/config.ghostty",
            "format": "ghostty",
            "mappings": [
                { "from": "theme.presets.palettes.${theme.palette}.ghostty", "to": "theme" }
            ]
        }
    ]
}
```

## Preview with peek

With the example saved, run this query. Single quotes keep the shell from interpreting the placeholder.

```sh
bloom peek -q 'theme.presets.palettes.${theme.palette}.starship'
```

The query prints `"catppuccin_mocha"`. To switch both apps, run `bloom apply -t kanagawa`. Bloom writes `kanagawa_dragon` to Starship and `Kanagawa Dragon` to Ghostty, then saves `kanagawa` as the active palette. The mappings stay the same.

## How paths resolve

- **Static paths** use dot notation and array indexes, such as `font.face`, `themes.available[1]`, or `petals[0].name`. You can combine references and array indexes, as in `presets.${active.group}[${active.index}].${apps[0]}`.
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

## Errors

Interpolation problems stop the run before any file is written. Messages include the petal name and destination, for example:

```text
Error: Petal 'ghostty', target 'theme': Missing reference 'theme.palette' in 'theme.presets.palettes.${theme.palette}.ghostty'.
```

Common causes are a malformed placeholder, a missing reference, a selector that resolves to an unsupported type, or an expanded path that does not exist in the config. Use `bloom peek -q '<path>'` to test a path before running `bloom apply`.

## Overrides run first

Command-line overrides such as `bloom apply -t kanagawa` are applied to the in-memory config before placeholders are resolved. That means `${theme.palette}` sees the new palette for this run, even though the saved config is only updated after every petal succeeds.
