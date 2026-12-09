import type { BunFile } from "bun";
import { GhosttyContent } from "../../models/Contents/GhosttyContent";
import { parseGhosttyConfig } from "../../utils/ghostty";
import { FileEditor } from "./FileEditor";

/** Creates working copies of Ghostty configuration files. */
export class GhosttyEditor extends FileEditor<GhosttyContent> {
    /**
     * Parses a Ghostty config without writing a working file.
     *
     * @param source The Ghostty config to read.
     * @param app An optional name for the working copy.
     * @returns Content containing the parsed lines and original source bytes.
     * @throws If the source cannot be read.
     */
    protected override async parse(source: BunFile, app?: string): Promise<GhosttyContent> {
        const snapshot = await source.arrayBuffer();
        const text = new TextDecoder().decode(snapshot);
        const lines = parseGhosttyConfig(text);

        return new GhosttyContent(this.name(source, app), lines, snapshot);
    }
}
