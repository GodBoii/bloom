import type { PaletteMap } from "./Palette";

export interface BloomConfig {
    theme?: ThemeConfig;
    /** Inline palette definitions. External palettes combine at read time. */
    palettes?: PaletteMap;
    font: FontConfig;
    petals: Petal[];
}

export interface ThemeConfig {
    /** Selected palette name, targeted by `bloom apply -t`. */
    palette?: string;
    /** Selected palette variant, targeted by `bloom apply -v`. */
    variant?: string;
}

export interface Petal {
    name: string;
    path: string;
    /** Leave empty or omit to infer the editor from the path's extension. */
    format?: string;
    mappings: PetalMapping[];
}

/**
 * Connects a value in Bloom's config to a setting in a petal's file.
 *
 * Bloom expands placeholders only in `from`. The destination editor interprets
 * `to` according to the petal's format and validates the selected value.
 *
 * @example Use the active palette to select a Starship setting.
 * ```ts
 * const mapping: PetalMapping = {
 *   from: "theme.active.starship",
 *   to: "palette",
 * };
 * ```
 */
export interface PetalMapping {
    /** A static or interpolated path relative to the root of Bloom's config. */
    from: string;
    /** A field path or setting name in the destination file. */
    to: string;
}

export interface FontConfig {
    face: string;
    size: number;
}

export type PetalFormat = "json" | "toml" | "ghostty" | "css";
