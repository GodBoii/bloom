import type { BunFile } from "bun";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import baseConfig from "../config/base.json";

/** Extensions used by Bloom-managed temporary files. */
export type FileExtension = "tmp" | "bak";

/** Fallback name used when a file has no usable display name. */
export const UNKNOWN_FILE_NAME = "unknown";

export const BLOOM_TEMP_PATH = join(tmpdir(), "bloom");

export const CONFIG_PATH = join(homedir(), ".config", "bloom", "config.json");

/** Returns the directory containing one petal's temporary files and backup. */
export function petalTempPath(name: string): string {
    return join(BLOOM_TEMP_PATH, sanitizeFileName(name));
}

/** Returns the durable snapshot used to revert one petal. */
export function petalBackupPath(name: string): string {
    return join(petalTempPath(name), "previous.json");
}


/**
 * Expands a leading standalone home-directory marker in a path.
 *
 * Only `~`, `~/`, and `~\\` prefixes are expanded. Embedded tildes and named
 * user paths such as `~other/config.json` are left unchanged.
 *
 * @param path The path to resolve.
 * @returns The path with a supported home-directory marker expanded.
 */
export function resolveFilePath(path: string): string {
    return path.replace(/^~(?=$|[\\/])/, () => homedir());
}

/**
 * Creates a lazy Bun file handle for a resolved path.
 *
 * This function does not create a filesystem file. A leading standalone `~`
 * is expanded before the handle is constructed.
 *
 * @param path The path represented by the Bun file handle.
 * @returns A Bun file handle for the resolved path.
 */
export function fileFromPath(path: string): BunFile {
    return Bun.file(resolveFilePath(path));
}

/**
 * Converts an arbitrary display name into a safe filename component.
 *
 * @param value The display name to sanitize.
 * @returns A non-empty filename component containing only safe characters.
 */
export function sanitizeFileName(value: string): string {
    return value.trim().replace(/[^a-zA-Z0-9._-]/g, "-") || UNKNOWN_FILE_NAME;
}

/** Opens the original config in the user's editor and waits for it to exit. */
export async function open(ps: string | undefined, path: string = CONFIG_PATH): Promise<void> {
    const editor = ps || process.env.VISUAL?.trim() || process.env.EDITOR?.trim();
    if (!editor)
        throw new Error("Set VISUAL or EDITOR to an editor executable, such as nano.");

    const editorArgs = Bun.which(editor) ? [editor] : editor.split(/\s+/);
    const child = Bun.spawn([...editorArgs, path], {
        stdin: "inherit",
        stdout: "inherit",
        stderr: "inherit",
    });

    const exitCode = await child.exited;
    if (exitCode !== 0)
        throw new Error(`Editor ${editor} exited with code ${exitCode}.`);
}

/**
 * Creates Bloom's working directories and seeds a missing config from
 * `config/base.json`. The template is bundled into the standalone executable.
 *
 * Exclusive creation leaves an existing config untouched, even when two
 * commands initialize Bloom at the same time.
 *
 * @throws If a directory or the initial config cannot be created.
 */
export async function init(): Promise<void> {
    await mkdir(BLOOM_TEMP_PATH, { recursive: true });
    await mkdir(dirname(CONFIG_PATH), { recursive: true });

    try {
        await writeFile(CONFIG_PATH, `${JSON.stringify(baseConfig, null, 4)}\n`, { flag: "wx" });
    } catch (error) {
        if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) {
            throw error;
        }
    }
}
