import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const entryPoint = fileURLToPath(new URL("../index.ts", import.meta.url));

let cwd: string;

beforeEach(async () => {
    cwd = await mkdtemp(join(tmpdir(), "bloom-cli-"));
});

afterEach(async () => {
    await rm(cwd, { recursive: true, force: true });
});

async function runCli(args: string[], editor: { VISUAL?: string; EDITOR?: string; } = {}) {
    const child = Bun.spawn([process.execPath, entryPoint, ...args], {
        cwd,
        env: { ...process.env, VISUAL: "", EDITOR: "", ...editor },
        stdout: "pipe",
        stderr: "pipe",
    });
    const [exitCode, stdout, stderr] = await Promise.all([
        child.exited,
        child.stdout.text(),
        child.stderr.text(),
    ]);
    return { exitCode, stdout, stderr };
}

describe("Bloom CLI", () => {
    test("opens the original config and forwards editor arguments", async () => {
        const result = await runCli([], { VISUAL: "echo --wait", EDITOR: "false" });

        expect(result.exitCode).toBe(0);
        expect(result.stdout.trim()).toBe("--wait config.json");
        expect(result.stderr).toBe("");
    });

    test("falls back to EDITOR when VISUAL is unset", async () => {
        const result = await runCli([], { EDITOR: "echo" });

        expect(result.exitCode).toBe(0);
        expect(result.stdout.trim()).toBe("config.json");
    });

    test("prints config with --peek without launching the editor", async () => {
        await Bun.write(join(cwd, "config.json"), '{"font":"CLI test font"}');
        const result = await runCli(["--peek"], { VISUAL: "false" });

        expect(result.exitCode).toBe(0);
        expect(result.stdout).toContain("CLI test font");
        expect(result.stderr).toBe("");
    });

    test.each(["--petals", "-p"])("lists only petals with %s", async (flag) => {
        await Bun.write(join(cwd, "config.json"), '{"font":"CLI test font","petals":["test-editor"]}');
        const result = await runCli([flag], { VISUAL: "false" });

        expect(result.exitCode).toBe(0);
        expect(result.stdout).toContain("test-editor");
        expect(result.stdout).not.toContain("CLI test font");
        expect(result.stderr).toBe("");
    });

    test("runs both config actions when both flags are set", async () => {
        await Bun.write(join(cwd, "config.json"), '{"font":"CLI test font","petals":["test-editor"]}');
        const result = await runCli(["--peek", "--petals"], { VISUAL: "false" });

        expect(result.exitCode).toBe(0);
        expect(result.stdout).toContain("CLI test font");
        expect(result.stdout.match(/test-editor/g)).toHaveLength(2);
        expect(result.stderr).toBe("");
    });

    test("shows help without a config file or an editor", async () => {
        const result = await runCli(["--help"]);

        expect(result.exitCode).toBe(0);
        expect(result.stdout).toContain("--peek");
        expect(result.stderr).toBe("");
    });

    test("rejects a misspelled option without launching the editor", async () => {
        const result = await runCli(["--peke"], { VISUAL: "echo" });

        expect(result.exitCode).not.toBe(0);
        expect(result.stderr).toContain("Unknown argument: peke");
        expect(result.stdout.trim()).toBe("");
    });

    test("explains how to configure a missing editor", async () => {
        const result = await runCli([]);

        expect(result.exitCode).not.toBe(0);
        expect(result.stderr).toContain("Set VISUAL or EDITOR");
    });

    test("reports an unsuccessful editor exit", async () => {
        const result = await runCli([], { VISUAL: "false" });

        expect(result.exitCode).not.toBe(0);
        expect(result.stderr).toContain("exited with code 1");
    });
});
