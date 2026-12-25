import { TOML, type BunFile } from "bun";
import { TomlContent, type TomlTable } from "../../models/Contents/TomlContent";
import { FileEditor } from "./FileEditor";

export class TomlEditor extends FileEditor<TomlContent> {
    protected override async parse(source: BunFile, app?: string): Promise<TomlContent> {
        const snapshot = await source.arrayBuffer();
        const text = new TextDecoder().decode(snapshot);
        const data = TOML.parse(text) as TomlTable;

        return new TomlContent(
            this.name(source, app),
            data,
            snapshot
        );
    }

}
