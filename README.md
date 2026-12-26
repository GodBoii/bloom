# 🌸 Bloom

Bloom keeps your preferences in one place. Each linked app is a **petal**: a config file with mappings that tell Bloom which settings to update.

> 🌱 One config, many petals.

## Get started

With [Bun](https://bun.com) installed, run these from the repo root:

```sh
bun install
./install.sh
bloom
```

The script builds a standalone `bloom` executable and installs it in Bun’s `bin` directory (`~/.bun/bin` by default). Make sure that directory is on your `PATH`.

Run `bloom` or `bloom --help` to see the command menu.

Run `bloom edit` to open `~/.config/bloom/config.json`. If the file is missing, Bloom creates it from [the starter config](./config/base.json). Updating Bloom leaves existing configs untouched.

Fill in the blank petal to link your first app. `bloom apply` skips a completely blank entry. Once you start filling it in, provide a name, path, and at least one mapping. Here’s how to link Ghostty to Bloom’s shared font setting.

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

## Supported formats

When you omit `format` or leave it empty, Bloom uses the extension of the configured `path`. Extension matching ignores case. A nonempty `format` always takes precedence.

| `format` | Recognized extensions | Supports |
| --- | --- | --- |
| `json` | `.json`, `.jsonc` | JSON and JSON with comments |
| `ghostty` | `.ghostty` | Ghostty’s `key = value` config |
| `toml` | `.toml` | TOML files with comments |

Extensionless files default to JSON, so keep `"format": "ghostty"` for `~/.config/ghostty/config`. For other extensions such as `.conf`, specify the format explicitly.

## Dynamic paths

Use `${...}` in a mapping’s `from` path to select a value from another part of your Bloom config. For example, Starship and Ghostty can share a palette choice even when they use different names for the same theme.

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
            "path": "~/.config/ghostty/config",
            "format": "ghostty",
            "mappings": [
                { "from": "theme.presets.palettes.${theme.palette}.ghostty", "to": "theme" }
            ]
        }
    ]
}
```

Preview a mapping with `peek`. Single quotes keep your shell from interpreting the placeholder.

```sh
bloom peek -q 'theme.presets.palettes.${theme.palette}.starship'
# "catppuccin_mocha"
```

Change only `theme.palette` to `"kanagawa"` and run `bloom apply`. Bloom writes `kanagawa_dragon` to Starship and `Kanagawa Dragon` to Ghostty. The mappings stay unchanged.

### How paths resolve

- Static paths such as `font.face` and `themes.available[1]` still work. You can combine references and array indexes, as in `presets.${active.group}[${active.index}].${apps[0]}`.
- Each placeholder reads a nonblank string or a nonnegative safe integer from the root of Bloom’s config. Selected names such as `night.v2` count as one key. To address a literal `${name}` key, write `"\\${name}"` in JSON.
- Only the path changes. For example, if `presets.logos.${theme.logo}.color` selects an object, a JSON petal receives the whole object. Each destination format still enforces its own value types.
- Bloom resolves placeholders once. Nested placeholders and selectors containing another placeholder are errors. Bloom never evaluates expressions, reads environment variables for placeholders, or interpolates `to`, file paths, or the final value.
- `apply` resolves all mappings after command-line overrides and prepares every edit before updating any app file or backup. A missing reference, malformed placeholder, missing source path, or incompatible destination stops the run. An I/O failure during the final writes can still leave earlier files updated.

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
