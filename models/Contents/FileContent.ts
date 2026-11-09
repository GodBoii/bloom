import { randomUUIDv7, type BunFile } from "bun";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { UNKNOWN_FILE } from "../../constants/files";
import type { FileExtensions } from "../FileExtensions";

/**
 * Holds parsed data, the validated source snapshot, and temporary-file metadata.
 *
 * Format-specific content classes extend this type with operations on their
 * parsed data. The base class owns common working-file lifecycle operations.
 *
 * @typeParam TData The parsed data represented by the content object.
 * @typeParam TPath The field-path format supported by the content type.
 * @typeParam TValue The value type returned and accepted by field operations.
 */
export abstract class FileContent<TData, TPath = string, TValue = unknown> {
  /** The time at which this content object was created. */
  public readonly createdAt = Date.now();

  /** A filesystem-safe display name for the content. */
  public readonly name: string;

  /** The absolute path reserved for the temporary working file. */
  public readonly tmp: string;

  /**
   * The captured source bytes used for both parsing and creating the working file.
   */
  public readonly snapshot: ArrayBuffer;

  protected constructor(name: string, public data: TData, snapshot: ArrayBuffer) {
    this.name = FileContent.sanitize(name);
    this.tmp = this.path("tmp");
    this.snapshot = snapshot;
  }

  private get file(): BunFile {
    return Bun.file(this.tmp);
  }

  /**
   * Gets a value from the parsed data held in memory.
   *
   * Implementations define their own path syntax and do not access the
   * filesystem while resolving a value.
   *
   * @param path The format-specific path of the value to retrieve.
   * @returns The current value, or `undefined` when the path is not present.
   *
   * @example
   * ```ts
   * const enabled = content.get("enabled");
   * ```
   */
  public abstract get(path: TPath): TValue | undefined;

  /**
   * Updates parsed data in memory without modifying a file.
   *
   * Changes remain in memory until {@link apply} is called.
   *
   * @param path The format-specific path to create or replace.
   * @param value The value to assign.
   * @returns This content object, allowing chained updates.
   *
   * @example
   * ```ts
   * content.set("enabled", true).set("port", 4000);
   * ```
   */
  public abstract set(path: TPath, value: TValue): this;

  /**
   * Serializes the current in-memory data to a destination file.
   *
   * Implementations control the output format. Calling this method is the
   * explicit persistence boundary for changes made through {@link set}.
   *
   * @param file The path or Bun file to overwrite with the current data.
   *
   * @example
   * ```ts
   * await content.apply("config.generated.json");
   * ```
   */
  public abstract apply(file: BunFile | string): Promise<void>;

  /**
   * Deletes the temporary working file if it exists.
   *
   * The operation is idempotent, so callers can safely invoke it during normal
   * disposal and error recovery.
   */
  public async cleanup(): Promise<void> {
    if (await this.file.exists()) {
      await this.file.delete();
    }
  }

  /**
   * Copies the current temporary working file to a unique backup file.
   *
   * The backup is stored in the system temporary directory. The caller owns the
   * returned file and is responsible for deleting it when it is no longer needed.
   *
   * @returns The absolute path of the newly created backup file.
   * @throws If the temporary working file does not exist or cannot be copied.
   */
  public async backup(): Promise<string> {
    if (!(await this.file.exists())) {
      throw new Error(
        `Cannot back up missing temporary file '${this.tmp}'.`,
      );
    }

    const destination = this.path("bak");
    await Bun.write(destination, this.file);
    return destination;
  }

  /**
   * Generates a unique path in the system temporary directory.
   *
   * @param ext The lifecycle-specific extension for the generated file.
   * @returns An absolute path containing the content name and a UUID.
   */
  private path(ext: FileExtensions): string {
    return join(
      tmpdir(),
      `bloom/${this.name}.${randomUUIDv7()}.${ext}`,
    );
  }

  /**
   * Converts an arbitrary display name into a safe filename component.
   *
   * @param value The display name to sanitize.
   * @returns A non-empty filename component containing only safe characters.
   */
  private static sanitize(value: string): string {
    return value.trim().replace(/[^a-zA-Z0-9._-]/g, "-") || UNKNOWN_FILE;
  }
}
