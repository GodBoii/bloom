import type { BunFile } from "bun";

export abstract class FileContent<T> {
  public readonly createdAt = Date.now();

  protected constructor(
    public readonly name: string = this.file.name || "file",
    public readonly src: string,
    public readonly tmp: string,
    public data: T
  ) {
    this.data = data;
  }

  private get file(): BunFile {
    return Bun.file(this.tmp);
  }

  /**
   * Wipes the temporary file that has been used to process the cofiguration
   */
  public async cleanup(): Promise<void> {
    if (!(await this.file.exists())) {
      throw new Error(
        `The temporary file at '${this.tmp}' cannot be cleaned. ` +
        "Try to remove it manually",
      );
    }

    await this.file.delete();
  }
}
