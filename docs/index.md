---
title: Introduction
description: "Bloom keeps your preferences in one place. Each linked app is a petal, and one config keeps them all in sync."
order: 1
group: Getting started
---

Bloom is a small command-line tool that keeps fonts, themes, and other settings in sync across the apps you use. Each linked app is a **petal**: a config file plus a handful of mappings that tell Bloom which settings to update.

Change a value once, run `bloom apply`, and every linked app follows. No more hopping between three config files just to change your font.

> I LOVE making changes in my configs. Fonts, themes, keybindings, you name it.
>
> — [the author](https://github.com/proudhAteR), from the Bloom README

## How it works

1. [Install Bloom](./installation.md) from a release.
2. Point Bloom at your app configs in one JSON [config file](./configuration.md), linking each file as a petal.
3. Preview values with `bloom peek`, then write every app at once with `bloom apply`.

A single petal looks like this:

```json
{
    "name": "ghostty",
    "path": "~/.config/ghostty/config",
    "format": "ghostty",
    "mappings": [{ "from": "font.face", "to": "font-family" }]
}
```

That mapping reads `font.face` from Bloom's config and writes it to `font-family` in `~/.config/ghostty/config`.

## What you get

- **One config, many petals** — link any number of apps to the same settings.
- **Dynamic paths** — point a mapping at another part of your config with `${...}` placeholders, so one palette choice can fan out to every app.
- **A few good formats** — JSON and JSONC, Ghostty's native `key = value` config, and TOML (comments stay put while values change).
- **Safe writes** — every mapping is resolved and every edit is staged on a temporary copy before any app file or backup is touched.
- **Backups on every apply** — the previous contents of each petal file are saved before Bloom overwrites it.
- **Three small commands** — `bloom edit`, `bloom peek`, and `bloom apply`.

## Where to next

- [Installation](./installation.md) — download Bloom and put it on your `PATH`.
- [Configuration](./configuration.md) — the config file, petals, and mappings.
- [Dynamic paths](./dynamic-paths.md) — reuse one value across petals.
- [How apply works](./how-apply-works.md) — staging, backups, symlinks, and failure behavior.
- [Commands](./commands.md) — every command, flag, and output rule.
- [Supported formats](./supported-formats.md) — JSON, Ghostty, TOML, and how Bloom picks one.
- [Files and environment](./files-and-environment.md) — config locations and environment variables.
- [Troubleshooting](./troubleshooting.md) — diagnose common errors.
- [Architecture](./architecture.md) — how the CLI and editors fit together.
- [Contributing](./contributing.md) — help Bloom learn new apps and formats.
