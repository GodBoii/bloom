import { describe, expect, test } from "bun:test";
import legacyConfig from "./fixtures/legacy-config.json";
import { JsonContent, type JsonObject, type JsonValue } from "../models/Contents/JsonContent";
import { PaletteResolver } from "../services/PaletteResolver";

function config(data: JsonValue) {
    return new JsonContent("config", data, new ArrayBuffer(0));
}

function resolve(data: JsonValue) {
    return new PaletteResolver(config(data)).resolve();
}

describe("inline palette resolution", () => {
    test("resolves inline palettes for active and palettes lookups", () => {
        const palettes = {
            catppuccin: {
                ghostty: "Catppuccin Mocha",
                zed: {
                    regular: "Catppuccin Mocha",
                    italic: "Catppuccin Mocha Italic",
                },
            },
            kanagawa: {
                ghostty: "Kanagawa Dragon",
                zed: {
                    regular: "Kanagawa Dragon",
                    italic: "Kanagawa Dragon Italic",
                },
            },
        };
        const source: JsonObject = {
            theme: { palette: "catppuccin", variant: "regular" },
            palettes,
            petals: [],
            "custom.path": { "literal.key": "untouched" },
            selector: "custom.path",
        };
        const effective = resolve(source);

        expect(effective.readPath("palettes")).toEqual(palettes);
        expect(effective.readPath("theme.active")).toEqual(palettes.catppuccin);
        expect(effective.readPath("theme.active.zed.${theme.variant}")).toBe(
            "Catppuccin Mocha",
        );
        expect(effective.readPath("palettes.${theme.palette}.ghostty")).toBe(
            "Catppuccin Mocha",
        );
        expect(effective.readPath("${selector}")).toEqual({ "literal.key": "untouched" });
        expect(effective.readPath("theme.palette")).toBe("catppuccin");
    });

    test("allows absent and empty palette sections without an active value", () => {
        const absent = resolve({ petals: [] });
        expect(absent.readPath("palettes")).toEqual({});
        expect(absent.readPath("theme.palette")).toBeUndefined();
        expect(absent.readPath("theme.active")).toBeUndefined();
        expect(absent.readPath("theme.active.ghostty")).toBeUndefined();

        const empty = resolve({
            theme: { palette: "", variant: "" },
            palettes: {},
            petals: [],
        });
        expect(empty.readPath("palettes")).toEqual({});
        expect(empty.readPath("theme.active")).toBeUndefined();
        expect(empty.readPath("theme.palette")).toBe("");
        expect(empty.readPath("theme.active.ghostty")).toBeUndefined();
        expect(() => empty.readPath("palettes.${theme.palette}.ghostty"))
            .toThrow("nonblank string");

        const missingSelection = resolve({
            theme: { palette: "missing", variant: "regular" },
            palettes: { catppuccin: { ghostty: "Catppuccin Mocha" } },
        });
        expect(() => missingSelection.readPath("theme.active")).toThrow(
            "Active palette 'missing' is not defined in 'palettes'. Defined palettes: catppuccin.",
        );
        expect(missingSelection.readPath("theme.palette")).toBe("missing");
        expect(() => missingSelection.readPath("theme.active.ghostty"))
            .toThrow("Active palette 'missing' is not defined in 'palettes'");
        expect(() => missingSelection.readPath("palettes.${theme.palette}.ghostty"))
            .toThrow("Active palette 'missing' is not defined in 'palettes'");
        expect(missingSelection.readPath("palettes.catppuccin.ghostty")).toBe(
            "Catppuccin Mocha",
        );
    });

    test("preserves non-object theme data and arbitrary keys named presets", () => {
        const effective = resolve({
            font: { face: "star" },
            presets: { star: { colors: { "1": "magenta" } } },
            theme: "new",
        });
        expect(effective.readPath("theme")).toBe("new");
        expect(effective.readPath("palettes")).toEqual({});
        expect(effective.readPath("presets.${font.face}.colors")).toEqual({
            "1": "magenta",
        });

        const nullable = resolve({ theme: null });
        expect(nullable.readPath("theme")).toBeNull();
        expect(nullable.readPath("palettes")).toEqual({});
    });

    test("changes selections without mutating the original data", () => {
        const sharedPalettes = {
            catppuccin: { ghostty: "Catppuccin Mocha" },
            kanagawa: { ghostty: "Kanagawa Dragon" },
        };
        const firstSource: JsonObject = {
            theme: { palette: "catppuccin", variant: "regular" },
            palettes: sharedPalettes,
            petals: [],
        };
        const secondSource: JsonObject = {
            ...firstSource,
            theme: { palette: "kanagawa", variant: "regular" },
        };
        const firstBefore = structuredClone(firstSource);
        const secondBefore = structuredClone(secondSource);

        const first = resolve(firstSource);
        const second = resolve(secondSource);

        expect(first.readPath("theme.active.ghostty")).toBe("Catppuccin Mocha");
        expect(second.readPath("theme.active.ghostty")).toBe("Kanagawa Dragon");
        expect(firstSource).toEqual(firstBefore);
        expect(secondSource).toEqual(secondBefore);
        expect(first.readPath("palettes")).not.toBe(sharedPalettes);
        expect(second.readPath("palettes")).not.toBe(sharedPalettes);

        const firstActive = first.readPath("theme.active") as JsonObject;
        firstActive.ghostty = "Changed in effective view";
        expect(firstSource).toEqual(firstBefore);
        expect(sharedPalettes.catppuccin.ghostty).toBe("Catppuccin Mocha");
        expect(second.readPath("theme.active.ghostty")).toBe("Kanagawa Dragon");
    });

    test("resolves nested variants and dotted palette names literally", () => {
        const name = "night.v2[0]\\alt";
        const effective = resolve({
            theme: { palette: name, variant: "italic" },
            palettes: {
                [name]: {
                    ghostty: "Night",
                    zed: { regular: "Night", italic: "Night Italic" },
                },
            },
        });

        expect(effective.readPath("theme.active.zed.${theme.variant}")).toBe(
            "Night Italic",
        );
        expect(effective.readPath("palettes.${theme.palette}.ghostty")).toBe("Night");
        expect(Object.hasOwn(effective.readPath("palettes") as JsonObject, name)).toBe(true);
    });

    test("rejects the isolated legacy palette fixture with migration steps", () => {
        const legacy = structuredClone(legacyConfig) as JsonValue;
        const before = structuredClone(legacy);

        expect(() => resolve(legacy)).toThrow(
            /theme\.presets\.palettes[\s\S]*top-level 'palettes'[\s\S]*theme\.active[\s\S]*did not modify/,
        );
        expect(legacy).toEqual(before);

        expect(() => resolve({
            theme: { presets: { palettes: {} } },
        })).toThrow("theme.presets.palettes");
    });

    test.each([
        [null, "must be a JSON object"],
        [[], "must be a JSON object"],
        ["config", "must be a JSON object"],
        [{ palettes: null }, "'palettes' section must be an object"],
        [{ palettes: [] }, "'palettes' section must be an object"],
        [{ palettes: "catppuccin" }, "'palettes' section must be an object"],
        [{ palettes: { catppuccin: null } }, "Palette 'catppuccin' in 'palettes' must be a JSON object"],
        [{ palettes: { catppuccin: [] } }, "Palette 'catppuccin' in 'palettes' must be a JSON object"],
        [{ palettes: { catppuccin: "mocha" } }, "Palette 'catppuccin' in 'palettes' must be a JSON object"],
        [{ palettes: { "": {} } }, "Palette names in 'palettes' must be nonblank"],
        [{ palettes: { "  ": {} } }, "Palette names in 'palettes' must be nonblank"],
        [{ theme: { palette: null } }, "'theme.palette' must be a string"],
        [{ theme: { palette: 3 } }, "'theme.palette' must be a string"],
        [{ theme: { palette: {} } }, "'theme.palette' must be a string"],
        [{ theme: { active: null } }, "theme.active"],
        [{ theme: { active: { ghostty: "Captured" } } }, "theme.active"],
    ])("rejects invalid palette shape %#", (data, message) => {
        expect(() => resolve(data as JsonValue)).toThrow(message);
    });
});
