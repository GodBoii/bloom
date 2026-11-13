import { JSONC, type BunFile } from "bun";
import {
    JsonContent,
    type JsonValue,
} from "../../models/Contents/JsonContent";
import { FileEditor } from "./FileEditor";

/**
 * Creates working copies of JSON and JSONC documents.
 *
 * Standard JSON remains supported because it is a subset of JSONC. Comments in
 * JSONC sources are accepted while the original source snapshot is preserved.
 */
export class JsonEditor extends FileEditor<JsonValue, JsonContent> {
    /**
     * Captures and parses a source file as JSONC without writing a working file.
     *
     * The captured bytes are stored on the returned content object so cloning can
     * write the exact snapshot that was successfully parsed, including comments.
     *
     * @param source The JSON or JSONC source file to capture and parse.
     * @param app An optional application name for the content.
     * @returns Content containing the parsed value and captured source bytes.
     * @throws A {@link SyntaxError} if the source does not contain valid JSONC.
     */
    protected async parse(source: BunFile, app?: string): Promise<JsonContent> {
        const snapshot = await source.arrayBuffer();
        const text = new TextDecoder().decode(snapshot);
        const data = JSONC.parse(text) as JsonValue;

        return new JsonContent(
            this.name(source, app),
            data,
            snapshot
        );
    }
}
