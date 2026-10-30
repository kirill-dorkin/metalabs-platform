// Данные кофейни — готовый файл, импортируйте: import { drinks } from "./data";
export type Drink = { id: number; title: string; price: number; about: string };

export const drinks: Drink[] = [
  { id: 1, title: "Латте", price: 250, about: "Эспрессо и много молока" },
  { id: 2, title: "Раф", price: 280, about: "Сливки и ванильный сахар" },
  { id: 3, title: "Капучино", price: 230, about: "Плотная молочная пена" },
];
