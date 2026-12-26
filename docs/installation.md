---
title: Installation
description: "Build the bloom executable with Bun, install it on your PATH, and check that everything works."
order: 2
group: Getting started
---

Bloom is a TypeScript CLI that runs on [Bun](https://bun.com). You will need [Bun](https://bun.com) and `git` installed before you start.

## Install

Clone the repo, install its dependencies, and run the installer:

```sh
git clone https://github.com/proudhAteR/bloom.git
cd bloom
bun install
./install.sh
```

`install.sh` compiles a standalone `bloom` executable from `index.ts` and copies it into Bun's bin directory: `~/.bun/bin` by default, or `$BUN_INSTALL/bin` if `BUN_INSTALL` is set. The build output is also left at `dist/bloom` inside the repo.

If that directory is not on your `PATH` yet, the script will remind you. Add it to your shell profile:

```sh
export PATH="$HOME/.bun/bin:$PATH"
```

## Verify

Run `bloom` with no arguments (or with `--help`) to see the command menu, and `--version` to check the installed version:

```sh
bloom --help
bloom --version
```

On a wide interactive terminal the help screen opens with Bloom's ASCII banner; when output is piped or the terminal is narrow, you get the plain usage text. `bloom --help` and `bloom --version` do not create or modify your config.

## First run

`bloom edit` opens `~/.config/bloom/config.json` in your editor. If the file does not exist yet, Bloom creates it from the starter config in `config/base.json`. Existing configs are left untouched, including when you update Bloom later.

```sh
bloom edit
```

`bloom peek` and `bloom apply` will also seed a missing config file before they run. Bloom never touches the config until you edit it or pass an override such as `bloom apply -f`.

### Run from source

You can try the CLI without installing it:

```sh
bun run index.ts --help
```

### Updating

Pull the latest changes and run the installer again. Your existing `~/.config/bloom/config.json` is preserved.

```sh
git pull
bun install
./install.sh
```

Ready to add an app? Head to [Configuration](./configuration.md).
