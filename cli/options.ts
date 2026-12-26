import type { InferredOptionTypes, Options } from "yargs";
export type PeekOptions = Partial<InferredOptionTypes<typeof peek>>;

/** Yargs provides the built-in help and version flags. */
export const aliases = { version: "v", help: "h" };

export const edit = {
    editor: {
        alias: "e",
        type: "string",
        describe: "Use this editor instead of VISUAL or EDITOR",
    },
} as const satisfies Record<string, Options>;

/** Boolean flags select their own config key. String options supply a path. */
export const peek = {
    petals: {
        alias: "p",
        type: "boolean",
        describe: "Print the configured petals and their mappings",
    },
    query: {
        alias: "q",
        type: "string",
        describe: "Print the value at a Bloom config path, such as font.face",
    },
} as const satisfies Record<string, Options>;

/** Each override declares the Bloom config path it updates. */
export const apply = {
    font: {
        alias: "f",
        type: "string",
        configPath: "font.face",
        describe: "Override font.face and save it after all petals update",
    },

    size: {
        alias: "s",
        type: "number",
        configPath: "font.size",
        describe: "Apply and save a new font size",
    },
} as const satisfies Record<string, Options & { configPath: string }>;

/** Read only declared options in order. Yargs groups repeated queries into arrays. */
export function peekPaths(options: PeekOptions): string[] {
    const names = Object.keys(peek) as (keyof PeekOptions)[];
    return names
        .flatMap(name => options[name] === true ? name : options[name])
        .filter(path => typeof path === "string");
}

/** Only declared overrides reach Bloom.apply, which skips undefined values. */
export function override(options: InferredOptionTypes<typeof apply>) {
    const names = Object.keys(apply) as (keyof typeof apply)[];
    return Object.fromEntries(names.map(name => [apply[name].configPath, options[name]]));
}
