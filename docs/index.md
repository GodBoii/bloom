---
title: Introduction
description: "Use Bloom to update settings across apps from one config file."
order: 1
group: Getting started
---

Bloom is a command-line tool for sharing settings across apps. For example, your editor and terminal might use different keys for the same font. Store the font name once in Bloom and tell it where each app expects that value.

## How it works

1. [Install Bloom](./installation.md) on macOS or Linux with Git and Bun.
2. Run `bloom edit` to open [your config](./configuration.md). Each entry in the `petals` array links one existing app file to Bloom. We call that entry a **petal**.
3. Run `bloom peek -q 'font.face'` to check the saved font name. This only shows the source value. It doesn’t check the app file or show a diff.
4. When you’re ready, run `bloom apply` to update all configured petals. Reload your apps if needed.

Here’s one entry for the `petals` array. Use the path to your own Ghostty file.

```json
{
    "name": "ghostty",
    "path": "~/.config/ghostty/config.ghostty",
    "format": "ghostty",
    "mappings": [{ "from": "font.face", "to": "font-family" }]
}
```

That mapping reads `font.face` from Bloom's config and writes it to `font-family` in `~/.config/ghostty/config.ghostty`.

## Before you apply

Bloom supports [JSON, JSONC, Ghostty, and TOML](./supported-formats.md). It prepares all edits before changing any app files, then backs up and writes each file in order. A write failure can leave some files updated. [Backups](./how-apply-works.md#backups) live in temporary storage and the next run can replace them.

## Where to next

- [Installation](./installation.md) — build Bloom and put it on your `PATH`.
- [Configuration](./configuration.md) — the config file, petals, and mappings.
- [Dynamic paths](./dynamic-paths.md) — reuse one value across petals.
- [How apply works](./how-apply-works.md) — staging, backups, symlinks, and failure behavior.
- [Commands](./commands.md) — every command, flag, and output rule.
- [Supported formats](./supported-formats.md) — JSON, Ghostty, TOML, and how Bloom picks one.
- [Files and environment](./files-and-environment.md) — config locations and environment variables.
- [Troubleshooting](./troubleshooting.md) — diagnose common errors.
- [Architecture](./architecture.md) — how the CLI and editors fit together.
- [Contributing](./contributing.md) — help Bloom learn new apps and formats.
