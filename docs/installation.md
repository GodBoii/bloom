---
title: Installation
description: "Build and install Bloom with Git and Bun on macOS or Linux."
order: 2
group: Getting started
---

## Install

Install Git and [Bun](https://bun.com) on macOS or Linux, then run

```sh
git clone https://github.com/proudhAteR/bloom.git &&
  cd bloom &&
  ./install.sh
```

The script installs dependencies from `bun.lock`, builds `dist/bloom`, and copies it to `~/.bun/bin/bloom` or `$BUN_INSTALL/bin/bloom` if you set `BUN_INSTALL`. No sudo is needed.

If your shell cannot find Bloom, add this line to your shell profile and run it in your current terminal.

```sh
export PATH="${BUN_INSTALL:-$HOME/.bun}/bin:$PATH"
```

If you previously installed Bloom in `~/.local/bin`, use `command -v bloom` to check which copy runs.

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

From your Bloom checkout, run

```sh
git pull --ff-only && ./install.sh
```

Your existing config stays in place. Back up your app configs before running `bloom apply`.

Ready to add an app? Head to [Configuration](./configuration.md).
