---
title: Configuration
description: "The Bloom config lives in one JSON file. Here is what goes in it, from starter petals to mappings and validation rules."
order: 3
group: Getting started
---

Bloom reads everything from `~/.config/bloom/config.json`. Run `bloom edit` to open it — Bloom uses `-e`, then `$VISUAL`, then `$EDITOR`. If the file is missing, Bloom creates it from the bundled starter config.

The file is parsed as JSONC, so comments (`//`, `/* */`) and trailing commas are allowed.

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

The starter includes three sections, but only `petals` has a fixed shape. You can add any other keys you need and use them as mapping sources.

| Field | Purpose |
| --- | --- |
| `petals` | Array of apps Bloom can edit. Required for `bloom apply`. |
| `font.face` | Font family name. Targeted by `bloom apply -f`. |
| `font.size` | Font size. Targeted by `bloom apply -s`. |
| `theme.palette` | Active theme preset name. Targeted by `bloom apply -t`. |
| `theme.variant` | Theme variant name. Targeted by `bloom apply -v`. |
| `theme.presets.palettes` | Map of theme presets, printed by `bloom peek -t` and often read through dynamic paths. |

Bloom does not interpret `font`, `theme`, or custom keys beyond the four CLI override paths above. They are your data — mappings read whatever shapes you put there.

## Petals

Each entry in `petals` links one app config file.

| Field | What it means |
| --- | --- |
| `name` | A label for the app, like `ghostty` or `starship`. Also names the backup folder, so keep names unique. |
| `path` | The config file Bloom should edit. A leading `~`, `~/`, or `~\` expands to your home directory. |
| `format` | Optional. One of `json`, `ghostty`, or `toml`. When omitted or empty, Bloom guesses from the extension of `path`. |
| `mappings` | A non-empty list of `{ "from", "to" }` pairs: the value to read from Bloom's config and the field or key to write in the app's file. |

The destination file must already exist — Bloom edits app configs, it does not create them.

Here is a petal that keeps Ghostty's font in sync with Bloom's `font.face`:

```json
{
    "font": { "face": "JetBrains Mono", "size": 13 },
    "petals": [
        {
            "name": "ghostty",
            "path": "~/.config/ghostty/config",
            "format": "ghostty",
            "mappings": [{ "from": "font.face", "to": "font-family" }]
        }
    ]
}
```

You can add more petals for each app. A petal can also have several mappings, and several petals can write to the same file — see [How apply works](./how-apply-works.md).

## Blank petals and validation

`bloom apply` skips a petal only when it is completely blank: `name` is `""`, `path` is `""`, `format` is missing or `""`, and `mappings` is empty. The starter petal matches this, so you can leave it in place while you add others.

Once you fill in any field, the entry becomes a configured petal and must have:

- a non-blank `name` and `path`;
- `format` either omitted, `""`, or a non-blank string;
- at least one mapping, each with non-blank `from` and `to` strings.

If a partially filled petal fails these rules, `bloom apply` stops with `The Bloom config must define valid petals and mappings.` and leaves every app file alone.

## Preview, then apply

Check values without touching any app files:

```sh
bloom peek -q 'font.face'
bloom peek
```

Then write every linked app at once:

```sh
bloom apply
```

You can override values on the fly too — for example, `bloom apply -f "JetBrains Mono"` resolves mappings with the new font, updates every petal, and saves the new font to Bloom's config only after every petal succeeds.

## What's next

- [Dynamic paths](./dynamic-paths.md) — reuse one value across petals.
- [How apply works](./how-apply-works.md) — what happens during an apply and where backups live.
- [Supported formats](./supported-formats.md) — teach a petal to read and write its file.
- [Commands](./commands.md) — full CLI reference.
