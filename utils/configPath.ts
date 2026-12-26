import { escapePath } from "dot-prop";
import type { JsonContent, JsonValue } from "../models/Contents/JsonContent";

/**
 * Reads a mapping's `from` path or a `bloom peek` query from the current config.
 *
 * Each `${...}` references a path from the config root. A nonblank string
 * selects a literal key, so a name like `night.v2` stays a single key.
 * A nonnegative safe integer can select an array element. Bloom expands
 * placeholders once and leaves the final value untouched.
 *
 * @param config The in-memory config, including any pending overrides.
 * @param template A static or interpolated path using {@link JsonContent.read}
 * syntax. Escape the dollar sign in `\${name}` to address a literal placeholder.
 * @returns The selected JSON value in its original type, or `undefined` for
 * a missing static path.
 * @throws A {@link TypeError} if a placeholder is malformed, a reference is
 * missing, a selector is invalid or recursive, or the expanded path is absent.
 * Invalid static paths propagate the underlying path parser's error.
 *
 * @example With `theme.palette` set to `"night"` and `theme.index` set to `0`,
 * this reads `presets.night.colors[0]`.
 * ```ts
 * const color = readConfigPath(config, "presets.${theme.palette}.colors[${theme.index}]");
 * ```
 */
export function readConfigPath(config: JsonContent, template: string): JsonValue | undefined {
    if (!template.includes("${")) return config.read(template);

    const path = template.replace(/\\\$\{[^{}]*\}|\$\{([^{}]*)\}|[{}]/g, (token, key?: string) => {
        if (token.startsWith("\\")) return token;
        const reference = key?.trim();
        if (!reference) throw new TypeError(`Malformed placeholder in '${template}'.`);

        const selector = lookup(config, reference, template);
        if (selector === undefined) {
            throw new TypeError(`Missing reference '${reference}' in '${template}'.`);
        }
        if (typeof selector === "number" && Number.isSafeInteger(selector) && selector >= 0) {
            return String(selector);
        }
        if (typeof selector !== "string" || !selector.trim()) {
            throw new TypeError(
                `Reference '${reference}' in '${template}' must be a nonblank string or a nonnegative integer.`,
            );
        }
        if (selector.includes("${")) {
            throw new TypeError(`Recursive interpolation through '${reference}' in '${template}' is not supported.`);
        }
        return escapePath(selector);
    });

    const value = lookup(config, path, template);
    if (value === undefined) {
        throw new TypeError(`Bloom config path '${path}' resolved from '${template}' does not exist.`);
    }
    return value;
}

/**
 * Reads one placeholder reference or the expanded path using Bloom's JSON reader.
 *
 * @param config The same in-memory config used for the entire interpolation.
 * @param path The concrete path to look up.
 * @param template The original path to include in diagnostics.
 * @returns The selected value, or `undefined` for a missing path or an
 * inherited method such as `toString`.
 * @throws A {@link TypeError} identifying both paths if the lookup fails.
 */
function lookup(config: JsonContent, path: string, template: string): JsonValue | undefined {
    try {
        const value = config.read(path);
        return typeof value === "function" ? undefined : value;
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new TypeError(`Invalid path '${path}' in '${template}'. ${reason}`, { cause: error });
    }
}
