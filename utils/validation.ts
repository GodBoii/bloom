import type { BloomConfig } from "../models/BloomConfig";
import type { JsonValue } from "../models/Contents/JsonContent";

export function isNonEmptyString(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}

export function isRecord(value: unknown): value is Record<string, JsonValue> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Identifies an unused petal in the starter config. Filling in any field
 * makes the entry subject to the usual path and mapping requirements.
 */
export function isBlankPetal(value: unknown): boolean {
    return isRecord(value)
        && value.name === ""
        && value.path === ""
        && (value.format === undefined || value.format === "")
        && Array.isArray(value.mappings)
        && value.mappings.length === 0;
}

function isConfiguredPetal(petal: JsonValue): boolean {
    return isRecord(petal)
        && isNonEmptyString(petal.name)
        && isNonEmptyString(petal.path)
        && (petal.format === undefined || petal.format === "" || isNonEmptyString(petal.format))
        && Array.isArray(petal.mappings)
        && petal.mappings.length > 0
        && petal.mappings.every((mapping) =>
            isRecord(mapping)
            && isNonEmptyString(mapping.from)
            && isNonEmptyString(mapping.to)
        );
}

export function isBloomConfig(value: JsonValue): value is BloomConfig & JsonValue {
    return isRecord(value)
        && Array.isArray(value.petals)
        && value.petals.every(petal => isBlankPetal(petal) || isConfiguredPetal(petal));
}
