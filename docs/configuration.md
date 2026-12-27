---
title: Configuration
description: "Set up your first app, map Bloom values to its settings, and check the result."
order: 3
group: Getting started
---

Bloom reads `~/.config/bloom/config.json` as JSON with support for comments and trailing commas. Run `bloom edit` to open it — Bloom uses `-e`, then `$VISUAL`, then `$EDITOR`. If the file is missing, Bloom creates it from the bundled starter config.

## Starter config

```json
{
    "theme": {
        "palette": "",
        "variant": "",
        "presets": {
            "palettes": {}
        }
    },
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

The starter includes three sections. Only `petals` is required for `bloom apply`. You can add any other keys you need and use them as mapping sources.

| Field | Purpose |
| --- | --- |
| `petals` | Array of apps Bloom can edit. Required for `bloom apply`. |
| `font.face` | Font family name. Targeted by `bloom apply -f`. |
| `font.size` | Font size. Targeted by `bloom apply -s`. |
| `theme.palette` | Active theme preset name. Targeted by `bloom apply -t`. |
| `theme.variant` | Theme variant name. Targeted by `bloom apply -v`. |
| `theme.presets.palettes` | Map of theme presets, printed by `bloom peek -t` and often read through dynamic paths. |

Setting a value in `font` or `theme` has no effect on an app until a mapping uses that value. Bloom doesn’t install fonts or download themes.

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

When the values and paths look right, update all linked apps. [Review the backup and failure behavior](./how-apply-works.md#failure-behavior) before you run this command.

```sh
bloom apply
```

You can override values on the fly too — for example, `bloom apply -f "JetBrains Mono"` resolves mappings with the new font, updates every petal, and saves the new font to Bloom's config only after every petal succeeds.

## What's next

- [Dynamic paths](./dynamic-paths.md) — reuse one value across petals.
- [How apply works](./how-apply-works.md) — what happens during an apply and where backups live.
- [Supported formats](./supported-formats.md) — choose the right format for an app file.
- [Commands](./commands.md) — full CLI reference.
