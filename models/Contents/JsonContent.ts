import { FileContent } from "./FileContent";

/** A value that can be represented by valid JSON. */
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue; };

/**
 * Represents validated JSON data, its source snapshot, and its working file.
 */
export class JsonContent extends FileContent<JsonValue> {
  /**
   * Creates content for a validated JSON document without writing a file.
   *
   * @param name A display name for the JSON document.
   * @param data The parsed JSON value.
   * @param snapshot The source bytes from which `data` was parsed.
   */
  public constructor(
    name: string,
    data: JsonValue,
    snapshot: ArrayBuffer,
  ) {
    super(name, data, snapshot);
  }
}
