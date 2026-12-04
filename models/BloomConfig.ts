export interface BloomConfig {
    petals: Petal[];
}

export interface Petal {
    name: string;
    path: string;
    mappings: PetalMapping[];
}

export interface PetalMapping {
    from: string;
    to: string;
}
