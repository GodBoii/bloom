import type { BunFile } from "bun";
import { mkdir } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

/** Extensions used by Bloom-managed temporary files. */
export type FileExtension = "tmp" | "bak";

/** Fallback name used when a file has no usable display name. */
export const UNKNOWN_FILE_NAME = "unknown";

export const BLOOM_TEMP_PATH = join(tmpdir(), "bloom");

export const CONFIG_PATH = "config.json";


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

/** Ensures Bloom's temporary directory exists. */
export async function init(): Promise<void> {
    await mkdir(BLOOM_TEMP_PATH, { recursive: true });
}
