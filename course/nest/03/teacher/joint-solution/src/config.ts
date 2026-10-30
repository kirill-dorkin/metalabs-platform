// Настройки магазина — внедряются по токену APP_CONFIG
export const APP_CONFIG = "APP_CONFIG";
export type AppConfig = { shop: string; currency: string; maxQty: number };
export const config: AppConfig = { shop: "Утро", currency: "сом", maxQty: 5 };
