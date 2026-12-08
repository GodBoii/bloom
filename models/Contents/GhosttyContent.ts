import type { GhosttyLine } from "../../utils/ghostty";
import { FileContent } from "./FileContent";

/** Represents the parsed lines and original snapshot of a Ghostty config. */
export class GhosttyContent extends FileContent<GhosttyLine[], string, string> {
    public override readonly format = "ghostty";

    public constructor(name: string, data: GhosttyLine[], snapshot: ArrayBuffer) {
        super(name, data, snapshot);
    }

    public override read(): GhosttyLine[];
    public override read<TResult = string>(key: string): TResult | undefined;
    public override read<TResult = string>(key?: string): GhosttyLine[] | TResult | undefined {
        if (key === undefined) return this.data;

        const assignment = this.data.findLast((line) => line.kind === "assignment" && line.key === key);
        if (assignment?.kind !== "assignment") return undefined;
        return assignment.value as TResult;
    }

    public override set(): never {
        throw new Error("Editing Ghostty config is not implemented yet.");
    }

    public override async apply(): Promise<void> {
        throw new Error("Writing Ghostty config is not implemented yet.");
    }
}
