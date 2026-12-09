export interface BloomConfig {
    font: FontConfig;
    petals: Petal[];
}

export interface Petal {
    name: string;
    path: string;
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
