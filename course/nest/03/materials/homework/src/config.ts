// Настройки — внедряются по токену CONFIG
export const CONFIG = "CONFIG";
export type Config = { shop: string; currency: string; lowStock: number };
export const config: Config = { shop: "Утро", currency: "сом", lowStock: 5 };
