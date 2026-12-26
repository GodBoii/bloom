import { peekPaths, type PeekOptions } from "./cli/options";
import type { BloomConfig, Petal } from "./models/BloomConfig";
import type { JsonContent, JsonValue } from "./models/Contents/JsonContent";
import { GhosttyEditor } from "./services/Editors/GhosttyEditor";
import { JsonEditor } from "./services/Editors/JsonEditor";
import { TomlEditor } from "./services/Editors/TomlEditor";
import * as fh from "./utils/file";
import { isBloomConfig } from "./utils/validation";

/** Maps petal format keys to editor instances. The keys also define {@link SupportedFormat}. */
const editors = { json: new JsonEditor(), ghostty: new GhosttyEditor(), toml: new TomlEditor() };

type SupportedFormat = keyof typeof editors;


interface ResolvedMapping {
    to: string;
    value: JsonValue;
}

/**
 * Reads Bloom's JSON/JSONC config and applies mappings to JSON, Ghostty, and TOML petals.
 *
 * {@link create} makes a temporary config clone. {@link apply}, {@link open},
 * and {@link peek} clean it up automatically. If you only read {@link config},
 * call {@link clean} when you're done with the instance.
 */
export class Bloom {
    private constructor(private readonly _config: JsonContent) { }

    /**
     * Creates a Bloom instance from the configured JSON file.
     *
     * Initializes the temporary directory and creates a starter config if the
     * file is missing, then parses and clones the config.
     *
     * @returns A Bloom instance backed by the parsed configuration clone.
     * @throws If the temporary directory cannot be initialized or the config
     * file cannot be read, parsed, or cloned.
     *
     * @example
     * ```ts
     * const bloom = await Bloom.create();
     * ```
     */
    public static async create(): Promise<Bloom> {
        await fh.init();
        const config = await editors.json.clone(fh.CONFIG_PATH);
        return new Bloom(config);
    }

    /**
     * Prints the selections requested by `bloom peek` without opening an editor.
     *
     * With no options, prints the complete config. Selections follow option
     * declaration order, with repeated queries in the order given. Each value is
     * formatted separately as JSON. A missing path prints `undefined`.
     *
     * @param options Controls which configuration values are printed.
     * @param options.petals Print the configured petals (`--petals` or `-p`).
     * @param options.query A path in Bloom's config (`--query` or `-q`).
     *
     * @example Print the first petal's name, as in `bloom peek -q 'petals[0].name'`.
     * ```ts
     * const bloom = await Bloom.create();
     * await bloom.peek({ query: "petals[0].name" });
     * ```
     */
    public async peek(options: PeekOptions = {}) {
        try {
            const paths = peekPaths(options);
            const outputs = paths.length
                ? paths.map(path => this._config.read(path))
                : [this._config.read()];

            for (const value of outputs) console.log(JSON.stringify(value, null, 2));
        } finally {
            this.clean();
        }
    }

    /**
     * Applies configured values to every petal destination.
     *
     * Overrides are applied in memory before mappings are resolved and saved to
     * the Bloom config only after all petals succeed. Petals are processed
     * sequentially, and each destination is backed up before its
     * mapped values are written. The Bloom configuration clone is cleaned up
     * before this method resolves or rejects.
     *
     * @param args Config paths and optional JSON values to use for this run.
     * Entries whose value is `undefined` are ignored.
     * @returns A promise that resolves after all petals have been processed.
     * @throws If the configuration or a mapping is invalid, or a petal cannot be
     * cloned, backed up, updated, or cleaned up.
     *
     * @example Apply values exactly as configured.
     * ```ts
     * await bloom.apply();
     * ```
     *
     * @example Apply and save a new font face, as in `bloom apply -f "SF Mono"`.
     * ```ts
     * await bloom.apply({ "font.face": "SF Mono" });
     * ```
     */
    public async apply(args: Record<string, JsonValue | undefined> = {}): Promise<void> {
        try {
            let hasOverrides = false;
            for (const [path, value] of Object.entries(args)) {
                if (value === undefined) continue;
                this._config.set(path, value);
                hasOverrides = true;
            }

            const { petals } = this.config;
            const applications = petals.map((petal) => ({
                petal,
                mappings: this.mappings(petal),
            }));

            for (const { petal, mappings } of applications) {
                await this.applyPetal(petal, mappings);
            }

            if (hasOverrides) await this._config.apply(fh.CONFIG_PATH);
        } finally {
            await this.clean();
        }
    }

    public async open(editor: string | undefined) {
        try {
            await fh.open(editor);
        }
        finally {
            this.clean()
        }
    }

    /** Deletes the temporary Bloom config clone if it still exists. */
    public async clean() {
        await this._config.cleanup();
    }

    /**
     * Returns the validated in-memory Bloom configuration.
     *
     * Validation ensures every petal has a name, destination path, and at least
     * one valid source-to-target mapping.
     *
     * @returns The parsed and validated Bloom configuration.
     * @throws A {@link TypeError} when petals or mappings are malformed.
     *
     * @example
     * ```ts
     * for (const petal of bloom.config.petals) {
     *   console.log(petal.name);
     * }
     * ```
     */
    public get config(): BloomConfig {
        const data: JsonValue = this._config.read();

        if (!isBloomConfig(data))
            throw new TypeError("The Bloom config must define valid petals and mappings.");

        return data;
    }


    private mappings(petal: Petal): ResolvedMapping[] {
        return petal.mappings.map(({ from, to }) => {
            const value = this._config.read(from);

            if (value === undefined)
                throw new TypeError(`Bloom config path '${from}' does not exist.`);

            return { to, value };
        });
    }

    private async applyPetal(petal: Petal, mappings: ResolvedMapping[]): Promise<void> {
        const format = (petal.format ?? "json") as SupportedFormat;
        const content = await this.getEditor(format)
            .clone(petal.path, petal.name);

        try {
            mappings.forEach(({ to, value }) => content.set(to, value));
            await Bun.write(fh.petalBackupPath(petal.name), content.snapshot);
            await content.apply(petal.path);
        } finally {
            await content.cleanup();
        }
    }

    private getEditor<F extends SupportedFormat>(format: F) {
        return editors[format];
    }
}
