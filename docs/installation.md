---
title: Installation
description: "Install a standalone Bloom release on macOS or Linux."
order: 2
group: Getting started
---

## Install

Check [GitHub Releases](https://github.com/proudhAteR/bloom/releases) for the first alpha. Until it is published, [build from source](#build-from-source).

Once published, download and inspect the alpha installer on macOS or Linux (ARM64 or x86-64). Back up your app configs before running `bloom apply`.

```sh
installer=$(mktemp) &&
  curl -q -fsSL --proto '=https' https://github.com/proudhAteR/bloom/releases/download/v0.1.0-alpha.1/get.sh -o "$installer" &&
  cat "$installer"
```

If you trust the script, run it in the same terminal without sudo.

```sh
sh "$installer"
```

The installer selects the archive for your platform, verifies its SHA-256 checksum, and installs `bloom` in `~/.local/bin`. It uses curl, tar, awk, and either sha256sum or shasum. You can also [download the archive and checksums](https://github.com/proudhAteR/bloom/releases) and extract the executable yourself.

If your shell cannot find `bloom`, add this line to your shell profile and run it in your current terminal.

```sh
export PATH="$HOME/.local/bin:$PATH"
```

To choose a different directory, set `BLOOM_INSTALL_DIR` before running the installer. For example, if you previously installed from source, use the same directory to avoid having two copies on your PATH.

```sh
export BLOOM_INSTALL_DIR="${BUN_INSTALL:-$HOME/.bun}/bin"
```

The checksums help detect corrupted downloads. Both the installer and checksums come from the same GitHub release, so installation depends on trusting the release publisher.

## Verify

Run `bloom` to see the command menu:

```sh
bloom
```

On a wide interactive terminal the help screen opens with Bloom's ASCII banner; when output is piped or the terminal is narrow, you get the plain usage text. `bloom --help` and `bloom --version` do not create or modify your config.

## First run

`bloom edit` opens `~/.config/bloom/config.json` in your editor. If the file does not exist yet, Bloom creates it from the starter config in `config/base.json`. Existing configs are left untouched, including when you update Bloom later.

```sh
bloom edit
```

`bloom peek` and `bloom apply` will also seed a missing config file before they run. Bloom never touches the config until you edit it or pass an override such as `bloom apply -f`.

## Updating

Each release installer downloads its own version. To upgrade, download and inspect the new release’s `get.sh` and run it again. The `latest` URL only selects stable releases. Your config stays in place. Use `command -v bloom` to check which executable your shell finds.

## Build from source

For development, install Git and [Bun](https://bun.com), then run

```sh
git clone https://github.com/proudhAteR/bloom.git
cd bloom
bun install --frozen-lockfile
bun run index.ts --help
```

Optionally run `./install.sh` to compile `dist/bloom` and install it in `${BUN_INSTALL:-$HOME/.bun}/bin`.

Ready to add an app? Head to [Configuration](./configuration.md).
