import type { BloomConfig } from "../models/BloomConfig";
import type { JsonValue } from "../models/Contents/JsonContent";

export function isNonEmptyString(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}

export function isRecord(value: unknown): value is Record<string, JsonValue> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isBloomConfig(value: JsonValue): value is BloomConfig & JsonValue {
    if (!isRecord(value) || !Array.isArray(value.petals)) return false;

    return value.petals.every((petal) =>
        isRecord(petal)
        && isNonEmptyString(petal.name)
        && isNonEmptyString(petal.path)
        && (petal.format === undefined || petal.format === "" || isNonEmptyString(petal.format))
        && Array.isArray(petal.mappings)
        && petal.mappings.length > 0
        && petal.mappings.every((mapping) =>
            isRecord(mapping)
            && isNonEmptyString(mapping.from)
            && isNonEmptyString(mapping.to)
        )
    );
}
