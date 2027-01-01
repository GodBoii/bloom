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
     * @throws If the source cannot be read or is not valid UTF-8.
     */
    protected override async parse(source: BunFile, app?: string): Promise<GhosttyContent> {
        const snapshot = await source.arrayBuffer();
        const name = this.name(source, app);
        let text: string;
        try {
            text = new TextDecoder("utf-8", { fatal: true }).decode(snapshot);
        } catch (cause) {
            throw new Error(`Ghostty config '${name}' is not valid UTF-8.`, { cause });
        }
        const lines = parseGhosttyConfig(text);

        return new GhosttyContent(name, lines, snapshot);
    }
}
