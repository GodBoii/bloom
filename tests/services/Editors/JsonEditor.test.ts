import { JSONC } from "bun";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import type { JsonContent } from "../../../models/Contents/JsonContent";
import { JsonEditor } from "../../../services/Editors/JsonEditor";
import {
    BLOOM_TEMP_PATH,
    fileFromPath,
    init,
    resolveFilePath,
    sanitizeFileName,
    UNKNOWN_FILE_NAME,
} from "../../../utils/file";

describe("file utilities", () => {
    test("expands standalone home-directory prefixes", () => {
        expect(resolveFilePath("~")).toBe(homedir());
        expect(resolveFilePath("~/config.json")).toBe(
            `${homedir()}/config.json`,
        );
        expect(resolveFilePath("~\\config.json")).toBe(
            `${homedir()}\\config.json`,
        );
    });

    test("leaves embedded and named-user tildes unchanged", () => {
        expect(resolveFilePath("/tmp/config~old.json")).toBe(
            "/tmp/config~old.json",
        );
        expect(resolveFilePath("~other/config.json")).toBe(
            "~other/config.json",
        );
    });

    test("creates lazy Bun file handles for resolved paths", () => {
        expect(fileFromPath("~/config.json").name).toBe(
            `${homedir()}/config.json`,
        );
    });

    test("sanitizes file names and provides a fallback", () => {
        expect(sanitizeFileName(" bloom app/config ")).toBe("bloom-app-config");
        expect(sanitizeFileName("   ")).toBe(UNKNOWN_FILE_NAME);
    });

    test("initializes the Bloom temp directory", async () => {
        await init();

        expect((await stat(BLOOM_TEMP_PATH)).isDirectory()).toBe(true);
    });
});

describe("JsonEditor", () => {
    const editor = new JsonEditor();
    const generatedFiles: string[] = [];
    let fixtureDirectory: string;

    beforeEach(async () => {
        fixtureDirectory = await mkdtemp(join(tmpdir(), "bloom-json-editor-"));
    });

    afterEach(async () => {
        await Promise.all(
            generatedFiles.splice(0).map((path) => rm(path, { force: true })),
        );
        await rm(fixtureDirectory, { recursive: true, force: true });
    });

    async function createSource(name: string, contents: string): Promise<string> {
        const path = join(fixtureDirectory, name);
        await writeFile(path, contents);
        return path;
    }

    function track(content: JsonContent): JsonContent {
        generatedFiles.push(content.tmp);
        return content;
    }

    test("clones and parses standard JSON", async () => {
        const sourceText = '{"name":"bloom","enabled":true}';
        const source = await createSource("config.json", sourceText);

        const content = track(await editor.clone(source));

        expect(content.name).toBe("config.json");
        expect(content.data).toEqual({ name: "bloom", enabled: true });
        expect(new TextDecoder().decode(content.snapshot)).toBe(sourceText);
        expect(await Bun.file(content.tmp).text()).toBe(sourceText);
    });

    test("reads the complete document when no path is provided", async () => {
        const source = await createSource(
            "config.json",
            '{"name":"bloom","nested":{"enabled":true}}',
        );
        const content = track(await editor.clone(source));

        expect(content.read()).toEqual({
            name: "bloom",
            nested: { enabled: true },
        });
    });

    test("reads a path with an explicit result type", async () => {
        const source = await createSource(
            "config.json",
            '{"petals":[{"name":"zed"},{"name":"vscode"}]}',
        );
        const content = track(await editor.clone(source));

        const petals = content.read<Array<{ name: string; }>>("petals");

        expect(petals?.map(({ name }) => name)).toEqual(["zed", "vscode"]);
    });

    test("rejects empty read paths", async () => {
        const source = await createSource("config.json", "{}");
        const content = track(await editor.clone(source));

        expect(() => content.read("")).toThrow("JSON paths cannot be empty.");
        expect(() => content.read([])).toThrow("JSON paths cannot be empty.");
    });

    test("preserves comments while parsing JSONC", async () => {
        const sourceText = `{
      // Comments remain in the working copy.
      "name": "bloom",
      "enabled": true,
    }`;
        const source = await createSource("config.jsonc", sourceText);

        const content = track(await editor.clone(source));

        expect(content.data).toEqual({ name: "bloom", enabled: true });
        expect(await Bun.file(content.tmp).text()).toBe(sourceText);
    });

    test("gets and sets fields in memory without changing files", async () => {
        const sourceText = '{"enabled":true,"port":3000}';
        const source = await createSource("config.json", sourceText);
        const content = track(await editor.clone(source));

        expect(content.read("enabled")).toBe(true);
        expect(content.read("missing")).toBeUndefined();

        content.set("enabled", false).set("port", 4000);

        expect(content.read("enabled")).toBe(false);
        expect(content.read("port")).toBe(4000);
        expect(await Bun.file(source).text()).toBe(sourceText);
        expect(await Bun.file(content.tmp).text()).toBe(sourceText);
    });

    test("gets and sets nested object and array values", async () => {
        const source = await createSource(
            "config.json",
            JSON.stringify({
                compilerOptions: { strict: true },
                servers: [{ port: 3000 }],
                "feature.flags": { enabled: true },
            }),
        );
        const content = track(await editor.clone(source));

        expect(content.read("compilerOptions.strict")).toBe(true);
        expect(content.read(["servers", 0, "port"])).toBe(3000);
        expect(content.read(["feature.flags", "enabled"])).toBe(true);

        content
            .set("compilerOptions.strict", false)
            .set(["servers", 0, "port"], 4000)
            .set(["logging", "level"], "debug");

        expect(content.read("compilerOptions.strict")).toBe(false);
        expect(content.read(["servers", 0, "port"])).toBe(4000);
        expect(content.read("logging.level")).toBe("debug");
    });

    test("rejects invalid array indexes while setting values", async () => {
        const source = await createSource(
            "config.json",
            '{"servers":[{"port":3000}]}',
        );
        const content = track(await editor.clone(source));

        expect(() => content.set(["servers", -1, "port"], 4000)).toThrow(
            "'-1' is not a valid array index.",
        );
        expect(content.read(["servers", 0, "port"])).toBe(3000);
    });

    test("does not replace primitive values while traversing a set path", async () => {
        const source = await createSource(
            "config.json",
            '{"logging":"disabled"}',
        );
        const content = track(await editor.clone(source));

        expect(() => content.set("logging.level", "debug")).toThrow(
            "Cannot traverse non-container value at 'logging'.",
        );
        expect(content.read("logging")).toBe("disabled");
    });

    test("applies in-memory data to a destination file", async () => {
        const sourceText = `{
      // This comment exists only in the original snapshot.
      "enabled": true,
    }`;
        const source = await createSource("config.jsonc", sourceText);
        const destination = join(fixtureDirectory, "applied.json");
        const bunDestination = Bun.file(
            join(fixtureDirectory, "applied-with-bun-file.json"),
        );
        const content = track(await editor.clone(source));

        content.set("enabled", false).set("port", 4000);
        await content.apply(destination);
        await content.apply(bunDestination);

        const expected = {
            enabled: false,
            port: 4000,
        };
        const destinationText = await Bun.file(destination).text();
        const bunDestinationText = await bunDestination.text();

        expect(JSONC.parse(destinationText)).toEqual(expected);
        expect(JSONC.parse(bunDestinationText)).toEqual(expected);
        expect(destinationText).toContain("// This comment exists only in the original snapshot.");
        expect(destinationText).toContain('"enabled": false');
        expect(await Bun.file(source).text()).toBe(sourceText);
        expect(await Bun.file(content.tmp).text()).toBe(sourceText);
    });

    test("reads an array document but rejects path access on it", async () => {
        const source = await createSource("config.json", "[1, 2, 3]");
        const content = track(await editor.clone(source));

        expect(content.read()).toEqual([1, 2, 3]);
        expect(() => content.read("0")).toThrow(TypeError);
        expect(() => content.set("0", 4)).toThrow(TypeError);
    });

    test("sanitizes a custom application name", async () => {
        const source = await createSource("config.json", "{}");

        const content = track(await editor.clone(source, " bloom app/config "));

        expect(content.name).toBe("bloom-app-config");
        expect(content.tmp).toContain("bloom-app-config");
    });

    test("creates a backup of the working copy", async () => {
        const sourceText = '{"version":1}';
        const source = await createSource("config.json", sourceText);
        const content = track(await editor.clone(source));

        const backup = await content.backup();
        generatedFiles.push(backup);

        expect(backup).toEndWith(".bak");
        expect(await Bun.file(backup).text()).toBe(sourceText);
    });

    test("cleanup is idempotent", async () => {
        const source = await createSource("config.json", "{}");
        const content = track(await editor.clone(source));

        await content.cleanup();
        await content.cleanup();

        expect(await Bun.file(content.tmp).exists()).toBe(false);
    });

    test("does not create a working file for invalid JSONC", async () => {
        const id = randomUUID();
        const app = `invalid-${id}`;
        const source = await createSource("invalid.jsonc", '{ "enabled": tru }');
        const workingDirectory = join(tmpdir(), "bloom");
        const filesBefore = new Set(await readdir(workingDirectory));

        await expect(editor.clone(source, app)).rejects.toThrow();

        const filesAfter = await readdir(workingDirectory);
        const createdFiles = filesAfter.filter((file) => !filesBefore.has(file));
        expect(createdFiles).toEqual([]);
    });

    test("creates unique working paths for repeated clones", async () => {
        const source = await createSource("config.json", "{}");

        const first = track(await editor.clone(source));
        const second = track(await editor.clone(source));

        expect(first.tmp).not.toBe(second.tmp);
    });
});
