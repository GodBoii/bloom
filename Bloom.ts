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
 * Coordinates Bloom configuration, JSON editing, and petal application.
 *
 * Instances own a temporary clone of the Bloom configuration. Use {@link create}
 * to initialize that clone and {@link clean} when the instance is no longer
 * needed. Configured values can be inspected with {@link config} or applied to
 * every configured petal with {@link apply}.
 */
export class Bloom {
    private constructor(private readonly _config: JsonContent) { }

    /**
     * Creates a Bloom instance from the configured JSON file.
     *
     * The Bloom temporary directory is initialized before the configuration is
     * parsed and cloned into a temporary working file.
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
     * Prints selected portions of the Bloom configuration as formatted JSON.
     *
     * When `peek` is enabled, the complete configuration is printed. When
     * `petals` is enabled, only the configured petals are printed. Both values
     * are printed when both options are enabled. The configuration clone is
     * cleaned up before this method resolves, including when printing fails.
     *
     * @param options Controls which configuration values are printed.
     * @param options.peek Whether to print the complete Bloom configuration.
     * @param options.petals Whether to print only the configured petals.
     * @returns A promise that resolves after output and cleanup complete.
     *
     * @example Print the complete configuration.
     * ```ts
     * await bloom.open({ peek: true, petals: false });
     * ```
     */
    public async open({ peek, petals, path }: { peek: boolean | undefined; petals: boolean | undefined; path: string | undefined; }) {
        const outputs = [
            { enabled: peek, value: this._config.read() },
            { enabled: petals, value: this._config.read("petals") },
            { enabled: path, value: path === undefined ? () => { } : this._config.read(path) }
        ].filter(({ enabled }) => enabled);

        try {
            for (const { value } of outputs) {
                const json = JSON.stringify(value, null, 2);
                console.log(json);
            }
        } finally {
            await this.clean();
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
     * @example Apply and save a new font face.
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

    /**
     * Deletes the temporary Bloom configuration clone when it exists.
     *
     * The operation is idempotent and can be called during normal disposal or
     * error recovery.
     *
     * @returns A promise that resolves after cleanup completes.
     */
    public async revert(name: string): Promise<void> {
        try {
            const petal = this.config.petals.find((candidate) => candidate.name === name);
            if (!petal) throw new TypeError(`Unknown petal '${name}'.`);

            const backupPath = fh.petalBackupPath(petal.name);
            const backup = fh.fileFromPath(backupPath);
            if (!(await backup.exists())) {
                throw new Error(`No previous version exists for petal '${name}'.`);
            }

            const destination = fh.fileFromPath(petal.path);
            const current = await destination.arrayBuffer();
            const previous = await backup.arrayBuffer();
            await Bun.write(destination, previous);
            await Bun.write(backupPath, current);
        } finally {
            await this.clean();
        }
    }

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
