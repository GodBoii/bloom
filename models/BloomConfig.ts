export interface BloomConfig {
    font: FontConfig;
    petals: Petal[];
}

export interface Petal {
    name: string;
    path: string;
    /** Leave empty or omit to infer the editor from the path's extension. */
    format?: string;
    mappings: PetalMapping[];
}

export interface PetalMapping {
    from: string;
    to: string;
}

export interface FontConfig {
    face: string;
    size: number;
}

export type PetalFormat = "json" | "toml" | "ghostty" | "css";
