// Готово: абонементы.
export type Plan = { name: string; price: number; perks: string[]; best: boolean };

export const plans: Plan[] = [
  { name: "Утро", price: 1500, perks: ["С 7:00 до 12:00", "Раздевалка"], best: false },
  { name: "Весь день", price: 2500, perks: ["С 7:00 до 23:00", "Сауна", "Бассейн"], best: true },
  { name: "С тренером", price: 5000, perks: ["Весь день", "8 тренировок"], best: false },
];
