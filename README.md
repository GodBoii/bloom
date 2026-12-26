# 🌸 Bloom

Bloom keeps your preferences in one place. Each linked app is a **petal**: a config file with mappings that tell Bloom which settings to update.

> 🌱 One config, many petals.

## Install

Check [GitHub Releases](https://github.com/proudhAteR/bloom/releases) for the first alpha. Until it is published, [build from source](./docs/installation.md#build-from-source).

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

The installer downloads a standalone binary to `~/.local/bin`. You can also [download a release manually](https://github.com/proudhAteR/bloom/releases). Git and Bun are optional.

## Documentation

Start with the [Bloom guide](./docs/index.md) or go straight to [installation](./docs/installation.md) and [configuration](./docs/configuration.md).

- [Commands](./docs/commands.md) and [how apply works](./docs/how-apply-works.md)
- [Supported formats](./docs/supported-formats.md) and [dynamic paths](./docs/dynamic-paths.md)
- [Files and environment](./docs/files-and-environment.md) and [troubleshooting](./docs/troubleshooting.md)
- [Architecture](./docs/architecture.md) and [contributing](./docs/contributing.md)

## Why Bloom?

You can ask anyone who’s ever worked with me on a project or even spent a little bit of time around me while I was coding. I LOVE making changes in my configs. Fonts, themes, keybindings, you name it.

Unfortunately, it was getting pretty tiring to go between three config files to change my font, knowing I could change it multiple times a **day** 😅.

![Me choosing my forever font: JetBrains Mono at 9, JetBrains Mono at noon, and JetBrains Mono again at 5](./font-meme.svg)

## Why TypeScript and Bun?

In my [dotfiles](https://github.com/proudhAteR/dotconf) you can find a small shell script that changes the fonts in some hardcoded apps. It was good but I knew I could build someting bigger and better.

This implementation was supposed to be a simple POC because I was planning on using this project as a way to learn Rust. Unfortunately I did not really spend a lot of time reading [the Rust Book](https://doc.rust-lang.org/book/), so I was not feeling confident enough to start the implementation in Rust, but I really wanted to build this app.

I hesitated a lot. I wanted to build it in C# first, and I even made a full vibe-coded POC, but I really ended up hating the codebase and the app itself. I tried again using Java because, as you are going to see in this codebase, I LOVE OOP. But I was not even able to successfully start the project.

I thought about using Swift (God knows how much I love this language), but the simple thought of having to install Xcode made me throw up. So I decided to go with the simplest language I know: ***TypeScript***.

I did some really deep research (asked ChatGPT) on the best way to handle files. It told me that Bun offered all the things I needed, and I went with it.

![The language tour: C#, Java, and Swift detours before TypeScript and Bun finally change a font](./language-meme.svg)

## Did you use AI?

Yes. I made the base architecture choices and had Codex beside me every time I had an idea I couldn’t quite implement or got blocked.

AI wrote most of the code documentations in this project. I personally like having a lot of documentation on the code I write expecially if I am going to share it with people.
It also wrote the installation script because I genuinely hate scripting.

AI also made that cool ascii art you see when using the `bloom` command :3

After implementing the first `FileEditor` (`JsonEditor`), I let Codex implement the Ghostty one, and OMG, it went so badly! I genuinely thought Sam Altman was trying to make me quit. The model was making some of the dumbest implementations I have ever seen, and it was saying some of the stupidest things I have ever read in my life.

![One more tiny revision: Codex suggests a special case instead of following JsonEditor](./ai-meme.svg)

## What’s next?

I only have a few things I’m thinking of implementing right now:

- [ ] Add a JSON Schema for autocomplete in Bloom config. Link it via `$schema`, suggest registered petal formats, and retain runtime validation.
- [ ] Add `bloom set <path> <value>` to save a single value in Bloom’s config without applying it to any petals.
- [ ] Retrieve themes and fonts available on a system and give autocomplete when filling the config file.
- [ ] Better feedback and visuals when commands run.
- [ ] Create a small landing page and documentation for you guys to use the app.

For the rest, I was hoping to let people give me ideas and even contribute to the project.

### Will you rewrite it in Rust?

It is definitely something I want to do, but I do not know if it will ever be public. This is, in my opinion, a really good project for learning a language.

## License

Licensed under the [MIT License](LICENSE).
