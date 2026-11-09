import type { BunFile } from "bun";
import { FileContent } from "./FileContent";

/** A value that can be represented by valid JSON. */
export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue; };

export type JsonObject = { [key: string]: JsonValue; };
export type JsonPathSegment = string | number;
export type JsonPath = string | readonly JsonPathSegment[];

/**
 * Represents validated JSON data, its source snapshot, and its working file.
 */
export class JsonContent extends FileContent<JsonValue, JsonPath, JsonValue> {
  public constructor(
    name: string,
    data: JsonValue,
    snapshot: ArrayBuffer,
  ) {
    super(name, data, snapshot);
  }

  /**
   * Gets a value from the in-memory JSON object.
   *
   * String paths use dot notation, such as `compilerOptions.strict`. Use an
   * array path when a key contains a dot or when traversing an array, such as
   * `["servers", 0, "port"]`. This method does not access the working file.
   *
   * @param path The top-level field or nested path to retrieve.
   * @returns The current value, or `undefined` when the path is not present.
   * @throws If the path is empty or the JSON document root is not an object.
   *
   * @example Read an object field with dot notation.
   * ```ts
   * const strict = content.get("compilerOptions.strict");
   * ```
   *
   * @example Read an array value with an explicit path.
   * ```ts
   * const port = content.get(["servers", 0, "port"]);
   * ```
   */
  public override get(path: JsonPath): JsonValue | undefined {
    let current: JsonValue | undefined = this.object();

    for (const segment of this.segments(path)) {
      current = this.child(current, segment);
      if (current === undefined) return undefined;
    }

    return current;
  }

  /**
   * Sets a value on the in-memory JSON object.
   *
   * String paths use dot notation. Array paths support array indexes and keys
   * containing dots. Missing intermediate objects are created automatically;
   * existing primitive values are never replaced during traversal. The working
   * file remains unchanged until {@link apply} is called.
   *
   * @param path The top-level field or nested path to create or replace.
   * @param value The JSON value to assign.
   * @returns This content object, allowing chained updates.
   * @throws If the path is empty, an array index is invalid, an intermediate
   * value is not an object or array, or the document root is not an object.
   *
   * @example Update nested values in memory.
   * ```ts
   * content
   *   .set("compilerOptions.strict", false)
   *   .set(["servers", 0, "port"], 4000);
   * ```
   *
   * @example Create missing intermediate objects.
   * ```ts
   * content.set("logging.level", "debug");
   * ```
   */
  public override set(path: JsonPath, value: JsonValue): this {
    const segments = this.segments(path);
    let current: JsonObject | JsonValue[] = this.object();

    for (let index = 0; index < segments.length - 1; index++) {
      const segment = segments[index]!;
      let next = this.child(current, segment);

      if (next === undefined) {
        next = typeof segments[index + 1] === "number" ? [] : {};
        this.assign(current, segment, next);
      }

      if (!this.container(next)) {
        throw new TypeError(
          `Cannot traverse non-container value at '${segments.slice(0, index + 1).join(".")}'.`,
        );
      }

      current = next;
    }

    this.assign(current, segments.at(-1)!, value);
    return this;
  }

  /**
   * Serializes the current in-memory data to a destination file.
   *
   * The destination is written as formatted standard JSON. JSONC comments from
   * the original snapshot are not represented in `data` and are not preserved.
   * Neither the original snapshot nor the temporary working file is modified
   * unless that file is explicitly supplied as the destination.
   *
   * @param file The path or Bun file to overwrite with the current data.
   * @throws If the destination cannot be written.
   *
   * @example Apply changes to a path.
   * ```ts
   * content.set("compilerOptions.strict", false);
   * await content.apply("tsconfig.updated.json");
   * ```
   *
   * @example Apply changes to a Bun file.
   * ```ts
   * await content.apply(Bun.file("config.updated.json"));
   * ```
   */
  public override async apply(file: BunFile | string): Promise<void> {
    const serialized = `${JSON.stringify(this.data, null, 2)}\n`;
    await Bun.write(file, serialized);
  }

  /** Normalizes a field or nested path into traversable segments. */
  private segments(path: JsonPath): JsonPathSegment[] {
    const segments = typeof path === "string" ? path.split(".") : [...path];

    if (segments.length === 0 || segments.some((segment) => segment === "")) {
      throw new TypeError("JSON paths cannot be empty.");
    }

    return segments;
  }

  /** Returns a child value from an object or array container. */
  private child(
    value: JsonValue | undefined,
    segment: JsonPathSegment,
  ): JsonValue | undefined {
    if (Array.isArray(value)) {
      const index = this.arrayIndex(segment);
      return index === undefined ? undefined : value[index];
    }

    return this.isObject(value) ? value[String(segment)] : undefined;
  }

  /** Assigns a value to an object field or array index. */
  private assign(
    container: JsonObject | JsonValue[],
    segment: JsonPathSegment,
    value: JsonValue,
  ): void {
    if (Array.isArray(container)) {
      const index = this.arrayIndex(segment);
      if (index === undefined) {
        throw new TypeError(`'${segment}' is not a valid array index.`);
      }

      container[index] = value;
      return;
    }

    container[String(segment)] = value;
  }

  /** Converts a path segment into a non-negative array index. */
  private arrayIndex(segment: JsonPathSegment): number | undefined {
    if (typeof segment === "number") {
      return Number.isInteger(segment) && segment >= 0 ? segment : undefined;
    }

    return /^(0|[1-9]\d*)$/.test(segment) ? Number(segment) : undefined;
  }

  /** Determines whether a JSON value can contain child values. */
  private container(value: JsonValue): value is JsonObject | JsonValue[] {
    return Array.isArray(value) || this.isObject(value);
  }

  /** Determines whether a JSON value is a non-array object. */
  private isObject(value: JsonValue | undefined): value is JsonObject {
    return value !== null && !Array.isArray(value) && typeof value === "object";
  }

  /** Returns the document root as an object for field-based operations. */
  private object(): JsonObject {
    if (!this.isObject(this.data)) {
      throw new TypeError(
        "JSON field access requires the document root to be an object.",
      );
    }

    return this.data;
  }
}
