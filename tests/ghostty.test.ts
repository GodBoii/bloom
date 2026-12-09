import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GhosttyContent } from "../models/Contents/GhosttyContent";
import { GhosttyEditor } from "../services/Editors/GhosttyEditor";
import { parseGhosttyConfig } from "../utils/ghostty";

test("clones a Ghostty config byte for byte and cleans up only the clone", async () => {
    const directory = await mkdtemp(join(tmpdir(), "bloom-ghostty-"));
    try {
        const sourcePath = join(directory, "config");
        const sourceText = "# Keep this comment\r\ntheme = Koda\r\nfont-size = 14";
        await Bun.write(sourcePath, sourceText);

        const content = await new GhosttyEditor().clone(sourcePath, "ghostty");
        try {
            expect(content.name).toBe("ghostty");
            expect(content.read("theme")).toBe("Koda");
            expect(content.read("font-size")).toBe("14");
            expect(await Bun.file(content.tmp).arrayBuffer())
                .toEqual(new TextEncoder().encode(sourceText).buffer);
        } finally {
            await content.cleanup();
        }

        expect(await Bun.file(content.tmp).exists()).toBe(false);
        expect(await Bun.file(sourcePath).text()).toBe(sourceText);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("reads Ghostty lines and looks up the last active assignment", () => {
    const source = "font-family = First\nfont-family = Second\n# font-family = Ignored\n# theme = Koda";
    const lines = parseGhosttyConfig(source);
    const content = new GhosttyContent("ghostty", lines, new TextEncoder().encode(source).buffer);

    expect(content.format).toBe("ghostty");
    expect(content.read()).toEqual(lines);
    expect(content.read("font-family")).toBe("Second");
    expect(content.read("theme")).toBeUndefined();
    expect(content.read("font-size")).toBeUndefined();
});

test("updates the last theme and preserves the surrounding text", async () => {
    const source = "theme = First\r\n# theme = Ignored\r\n  theme  =  Second  ";
    const content = new GhosttyContent("ghostty", parseGhosttyConfig(source), new TextEncoder().encode(source).buffer);

    const directory = await mkdtemp(join(tmpdir(), "bloom-ghostty-"));
    try {
        const path = join(directory, "config");
        const destination = Bun.file(path);
        expect(content.set("theme", "Koda").read("theme")).toBe("Koda");
        expect(await destination.exists()).toBe(false);
        await content.apply(destination);
        expect(await Bun.file(path).text()).toBe("theme = First\r\n# theme = Ignored\r\n  theme  =  Koda  ");
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("appends a missing font without activating a commented assignment", () => {
    const source = "# font-family = Ignored\r\ntheme = Koda";
    const content = new GhosttyContent("ghostty", parseGhosttyConfig(source), new TextEncoder().encode(source).buffer);
    content.set("font-family", "JetBrains Mono");
    expect(content.read().map(({ text, ending }) => text + ending).join("")).toBe(`${source}\r\nfont-family = JetBrains Mono`);
});

test("uses the same assignment rules regardless of the setting name", () => {
    const source = "font-family = First\nfont-family = Second";
    const content = new GhosttyContent("ghostty", parseGhosttyConfig(source), new TextEncoder().encode(source).buffer);
    content.set("font-family", "New").set("font-size", "14").set("font-size", "16");
    expect(content.read()).toEqual(parseGhosttyConfig("font-family = First\nfont-family = New\nfont-size = 16"));
    expect(() => content.set("font-size", "First\nSecond")).toThrow("single-line string");
    expect(() => content.set("# comment", "16")).toThrow("Invalid Ghostty setting key");
});

test("distinguishes comments, blank lines, assignments, and other text", () => {
    const lines = parseGhosttyConfig("  # font-family = SF Mono\n \t\n  font-family  =  JetBrains Mono  \nunknown text");

    expect(lines.map(({ kind }) => kind)).toEqual(["comment", "blank", "assignment", "other"]);
    expect(lines[2]).toEqual({
        kind: "assignment",
        text: "  font-family  =  JetBrains Mono  ",
        ending: "\n",
        key: "font-family",
        value: "JetBrains Mono",
    });
});

test("keeps repeated keys, empty values, and equals signs inside values", () => {
    const lines = parseGhosttyConfig("font-family = First\nfont-family = Second\nkeybind = ctrl+a=text:a=b\nfont-family =");

    expect(lines.filter((line) => line.kind === "assignment").map(({ key, value }) => [key, value])).toEqual([
        ["font-family", "First"],
        ["font-family", "Second"],
        ["keybind", "ctrl+a=text:a=b"],
        ["font-family", ""],
    ]);
});

test.each(["", "\n", "theme = Koda\r\n\r\n# comment\n", "theme = Koda\nfont-size = 13"])(
    "preserves source text and line endings for %j",
    (source) => {
        expect(parseGhosttyConfig(source).map(({ text, ending }) => text + ending).join("")).toBe(source);
    },
);
