import { randomUUIDv7, type BunFile } from "bun";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FileContent } from "../models/FileContent";

/**
 * Provides shared operations for cloning, reading, and backing up files.
 * Concrete editors define how a file is converted into format-specific content.
 *
 * @typeParam U The parsed data represented by the file content.
 * @typeParam T The format-specific {@link FileContent} implementation.
 */
export abstract class FileEditor<U, T extends FileContent<U>> {

  /**
   * Copies a source file to a uniquely named file in the system temporary
   * directory and creates a format-specific content object for the clone.
   *
   * @param path The source file or path to clone.
   * @param app An optional application name to include in the temporary filename.
   * @returns The content object representing the cloned file.
   */
  public async clone(path: string, app: string | null): Promise<T> {
    const file = Bun.file(path);
    const destination = this.temp(file, app);

    await Bun.write(destination, file);
    return this.content(
      file, destination, this.name(file, app)
    );
  }

  /**
   * Creates the format-specific content object returned by this editor.
   *
   * Implementations can parse the source or temporary file and attach any
   * additional data required by the file format.
   *
   * @param source The original source file.
   * @param tmp The path to the temporary clone.
   * @param name The sanitized application or source name associated with the clone.
   * @returns A format-specific content object.
   */
  protected abstract content(source: BunFile, tmp: string, name?: string): T;

  /**
   * Reads the editor's file and transforms it into format-specific content.
   *
   * @returns The parsed content represented by this editor.
   */
  public abstract read(): T;

  /**
   * Creates a backup of a file and returns its format-specific content.
   *
   * @param path The path of the file to back up.
   * @param app An optional application name to include in the backup filename.
   * @returns The content object representing the backup.
   */
  public abstract backup(path: string, app: string | null): Promise<T>;

  /**
   * Generates a unique destination path in the system temporary directory.
   *
   * The filename includes a sanitized application or source name and a UUID to
   * avoid collisions.
   *
   * @param file The source file used to derive the temporary filename.
   * @param app An optional application name to use instead of the source name.
   * @returns The absolute path of the temporary file.
   */
  protected temp(file: BunFile, app: string | null): string {
    const name = this.name(file, app);
    return join(
      tmpdir(),
      `bloom.${name}.${randomUUIDv7()}.tmp`,
    );
  }

  /**
   * Produces a filesystem-safe name for a temporary or backup file.
   *
   * The trimmed application name is preferred when provided; otherwise, the
   * source file name is used. Unsupported characters are replaced with hyphens.
   *
   * @param file The source file whose name is used as a fallback.
   * @param app An optional application name to sanitize.
   * @returns A non-empty, filesystem-safe name.
   */
  private name(file: BunFile, app: string | null): string {
    const source = file.name;
    return (app?.trim() || source || "file").replace(
      /[^a-zA-Z0-9._-]/g,
      "-",
    );
  }
}
