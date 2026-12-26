import { type BunFile } from "bun";
import { open } from "node:fs/promises";
import { basename, dirname } from "node:path";

import {
    BLOOM_TEMP_PATH,
    ensurePrivateDirectory,
    fileFromPath,
    UNKNOWN_FILE_NAME,
} from "../../utils/file";

type CloneableContent = {
    readonly tmp: string;
    readonly snapshot: ArrayBuffer;
    cleanup(): Promise<void>;
};

/**
 * Coordinates format-specific validation and creation of temporary working files.
 *
 * Concrete editors capture and parse source files into format-specific content.
 * This base class writes the validated snapshot owned by that content.
 *
 * @typeParam T The format-specific content returned by the editor.
 */
export abstract class FileEditor<T extends CloneableContent> {

    /**
     * Parses a source file and creates a temporary working copy of its snapshot.
     *
     * The format-specific parser captures the source bytes, validates them, and
     * stores that snapshot on the returned content object. Only after parsing
     * succeeds are those same bytes written to the temporary working file.
     *
     * @param path The source path to clone. A leading `~` path segment resolves
     * to the current user's home directory.
     * @param app An optional application name used in the working filename.
     * @returns The parsed content associated with the temporary working copy.
     * @throws If the source cannot be read or parsed, or the copy cannot be written.
     */
    public async clone(path: string, app?: string): Promise<T> {
        const source = fileFromPath(path);
        const content = await this.parse(source, app);

        await ensurePrivateDirectory(BLOOM_TEMP_PATH);
        await ensurePrivateDirectory(dirname(content.tmp));
        const file = await open(content.tmp, "wx", 0o600);
        try {
            try {
                await file.writeFile(new Uint8Array(content.snapshot));
            } finally {
                await file.close();
            }
        } catch (error) {
            await content.cleanup().catch(() => undefined);
            throw error;
        }

        return content;
    }

    /**
     * Captures and parses a source into a format-specific content object.
     *
     * Implementations must retain the captured source bytes in the returned
     * content object so {@link clone} can write the exact data that was parsed.
     * This method must not create or modify the temporary working file.
     *
     * @param source The source file to capture and parse.
     * @param app An optional application name used to identify the working file.
     * @returns Content containing parsed data and its validated source snapshot.
     * @throws If the source cannot be read or is invalid for the supported format.
     */
    protected abstract parse(source: BunFile, app?: string): Promise<T>;

    /**
     * Chooses a display name for a working file.
     *
     * A non-empty application name takes precedence over the source basename.
     * Final filesystem sanitization is performed by {@link FileContent} so every
     * content object enforces the same safety invariant.
     *
     * @param file The source file whose basename is used as a fallback.
     * @param app An optional application name.
     * @returns A non-empty name suitable for passing to a content object.
     */
    protected name(file: BunFile, app?: string): string {
        const source = file.name ? basename(file.name) : "";
        return app?.trim() || source || UNKNOWN_FILE_NAME;
    }
}
