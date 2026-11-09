import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { JsonContent } from "../../../models/Contents/JsonContent";
import { JsonEditor } from "../../../services/Editors/JsonEditor";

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

    expect(content.get("enabled")).toBe(true);
    expect(content.get("missing")).toBeUndefined();

    content.set("enabled", false).set("port", 4000);

    expect(content.get("enabled")).toBe(false);
    expect(content.get("port")).toBe(4000);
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

    expect(content.get("compilerOptions.strict")).toBe(true);
    expect(content.get(["servers", 0, "port"])).toBe(3000);
    expect(content.get(["feature.flags", "enabled"])).toBe(true);

    content
      .set("compilerOptions.strict", false)
      .set(["servers", 0, "port"], 4000)
      .set(["logging", "level"], "debug");

    expect(content.get("compilerOptions.strict")).toBe(false);
    expect(content.get(["servers", 0, "port"])).toBe(4000);
    expect(content.get("logging.level")).toBe("debug");
  });

  test("applies in-memory data to a destination file", async () => {
    const sourceText = `{
      // This comment exists only in the original snapshot.
      "enabled": true,
    }`;
    const source = await createSource("config.jsonc", sourceText);
    const destination = join(fixtureDirectory, "applied.json");
    const content = track(await editor.clone(source));

    content.set("enabled", false).set("port", 4000);
    await content.apply(destination);

    expect(JSON.parse(await Bun.file(destination).text())).toEqual({
      enabled: false,
      port: 4000,
    });
    expect(await Bun.file(source).text()).toBe(sourceText);
    expect(await Bun.file(content.tmp).text()).toBe(sourceText);
  });

  test("rejects field access when the JSON root is not an object", async () => {
    const source = await createSource("config.json", "[1, 2, 3]");
    const content = track(await editor.clone(source));

    expect(() => content.get("0")).toThrow(TypeError);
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
