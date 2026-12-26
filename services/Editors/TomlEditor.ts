import { parse } from "@decimalturn/toml-patch";
import type { BunFile } from "bun";
import { TomlContent, type TomlTable } from "../../models/Contents/TomlContent";
import { FileEditor } from "./FileEditor";

/**
 * Creates working copies of petals configured with `"format": "toml"`.
 *
 * @example Write a preview while leaving the source file untouched.
 * ```ts
 * const content = await new TomlEditor().clone("alacritty.toml");
 * try {
 *   content.set("font.normal.family", "JetBrains Mono");
 *   await content.apply("preview.toml");
 * } finally {
 *   await content.cleanup();
 * }
 * ```
 */
export class TomlEditor extends FileEditor<TomlContent> {
    /**
     * Uses the same parser as the patcher so both interpret the opening newline
     * of a multiline string consistently. Otherwise an unrelated edit can add
     * an escaped newline to the string on every apply.
     *
     * @param source The TOML file to read.
     * @param app An optional petal name for the working copy.
     * @returns The parsed table and source bytes used by {@link FileEditor.clone}.
     * @throws If the source cannot be read or parsed as TOML.
     */
    protected override async parse(source: BunFile, app?: string): Promise<TomlContent> {
        const snapshot = await source.arrayBuffer();
        const text = new TextDecoder().decode(snapshot);
        const data = parse(text) as TomlTable;

        return new TomlContent(
            this.name(source, app),
            data,
            snapshot
        );
    }

}
