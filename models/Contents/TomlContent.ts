import { patch } from "@decimalturn/toml-patch";
import { getProperty, setProperty } from "dot-prop";
import { fileFromPath } from "../../utils/file";
import { FileContent } from "./FileContent";

export type TomlValue =
    | string
    | number
    | boolean
    | Date
    | TomlValue[]
    | TomlTable;

export interface TomlTable {
    [key: string]: TomlValue;
}

export class TomlContent extends FileContent<TomlTable, string, TomlValue> {
    public override readonly format = "toml";

    constructor(name: string, data: TomlTable, snapshot: ArrayBuffer) {
        super(name, data, snapshot);
    }

    public override read(): TomlTable;
    public override read<TResult = TomlValue>(path: string): TResult | undefined;
    public override read<TResult = TomlValue>(path?: string): TomlTable | TResult | undefined {
        if (path === undefined) return this.data;

        return getProperty(this.data, path) as TResult | undefined;
    }

    public override set(path: string, value: TomlValue): this {
        setProperty(this.data, path, value);
        return this;
    }


    public override async apply(file: Bun.BunFile | string): Promise<void> {
        const destination = typeof file === "string" ? fileFromPath(file) : file;
        const serialized = new TextDecoder().decode(this.snapshot);

        await Bun.write(destination, patch(serialized, this.data));
    }
}
