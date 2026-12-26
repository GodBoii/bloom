---
title: Contributing
description: "Bloom is small, readable TypeScript — and there is plenty of room to help it grow. Here is how to get involved."
order: 10
group: Community
---

Bloom is a small, readable TypeScript project built on Bun, and contributions of every size are welcome — code, docs, bug reports, or a fresh idea.

I'm looking for people to help me extend the app. New formats, new editors, and anything that makes Bloom nicer to use are all fair game.

## Good places to help

- **Add a format or an editor.** Bloom knows JSON, Ghostty, and TOML today. YAML, INI, or another editor's config would make plenty of petals bloom.
- **Build a roadmap item.** A JSON Schema for config autocomplete, a `bloom set` command, and system font/theme discovery are all on the list below.
- **Improve CLI feedback.** Clearer progress output and nicer visuals when commands run are still open.
- **Report bugs and rough edges.** Open an issue with what you expected and what happened instead, plus your OS and Bloom version (`bloom --version`).
- **Fix docs and examples.** If something here was confusing, a small docs pull request is a real contribution.

## Development setup

Clone the repo and install dependencies with Bun:

```sh
git clone https://github.com/proudhAteR/bloom.git
cd bloom
bun install
```

Run the test suite:

```sh
bun test
```

Try the CLI straight from source without installing it:

```sh
bun run index.ts --help
bun run index.ts peek -q 'font.face'
```

The CLI requires no build step while developing — Bun runs the TypeScript directly. `./install.sh` is only needed when you want a standalone binary. Tests are split between the CLI, config path interpolation, Ghostty parsing, and the JSON editor; see [Architecture](./architecture.md) for a tour of the codebase.

## What's next

The README keeps a short roadmap:

- [ ] Add a JSON Schema for autocomplete in Bloom config. Link it via `$schema`, suggest registered petal formats, and retain runtime validation.
- [ ] Add `bloom set <path> <value>` to save a single value in Bloom's config without applying it to any petals.
- [ ] Retrieve themes and fonts available on a system and give autocomplete when filling the config file.
- [ ] Better feedback and visuals when commands run.
- [x] Create a small landing page and documentation (you are reading it).

The README also mentions that a Rust rewrite is something the author wants to explore as a personal learning project; it is not part of the current JavaScript/TypeScript roadmap.

## Opening a pull request

1. Fork the repo and create a branch for your change.
2. Keep the change focused — one feature or fix per pull request.
3. Run `bun test`, and add tests when you touch behavior.
4. Describe what changed and why in the pull request.

For a new format or editor, the [Architecture guide](./architecture.md#adding-a-format-or-editor) lists the files to add and wire up.

Not sure where to start? Open an [issue](https://github.com/proudhAteR/bloom/issues) and say hi — I'd love to hear what you want Bloom to do next.

## Publishing a release

To test all four builds without publishing, open Actions → Release → Run workflow on GitHub. Manual runs upload test artifacts only. Only a version tag push can create a draft.

Set `version` in `package.json` to a stable version such as `0.1.0` or a numbered prerelease such as `0.1.0-alpha.1`, `0.1.0-beta.1` or `0.1.0-rc.1`. Add optional notes in `.github/releases/v<version>.md` and commit the changes. The CLI reads this value directly and Bun embeds it in the standalone binary. From the commit you want to release, run

```sh
tag="v$(bun run index.ts --version)"
git tag "$tag"
git push origin "$tag"
```

The release workflow runs tests, builds standalone binaries and checks the CLI version against the tag on each platform. Once all four builds pass, it creates a draft with four archives, `SHA256SUMS` and a version-specific `get.sh`. Prerelease drafts have the prerelease box selected. Without a notes file, GitHub generates the notes.

Review the six assets, notes and prerelease setting in GitHub Releases before publishing. Published assets are immutable. Fixes require a new version and tag.

## License

Bloom is open source under the [MIT License](../LICENSE).
