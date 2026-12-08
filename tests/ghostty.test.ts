import { expect, test } from "bun:test";
import { GhosttyContent } from "../models/Contents/GhosttyContent";
import { parseGhosttyConfig } from "../utils/ghostty";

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
