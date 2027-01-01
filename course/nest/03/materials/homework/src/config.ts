// Настройки магазина, их внедряют по токену CONFIG. Порог minStock: если штук меньше, пора заказывать
export const CONFIG = "CONFIG";
export type Config = { currency: string; minStock: number };
export const config: Config = { currency: "сом", minStock: 5 };

// Функция, которая пишет сумму с валютой: money(780) → "780 сом". Её собирает фабрика (шаг 4)
export const MONEY = "MONEY";
export type Money = (n: number) => string;
