export interface BloomConfig {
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

export type PetalFormat = "json" | "toml" | "ghostty" | "css";
