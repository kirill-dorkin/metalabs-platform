// Товары магазина — готовый файл, импортируйте: import { products } from "./data";
export type Product = { id: number; title: string; price: number; about: string };

export const products: Product[] = [
  { id: 1, title: "Наушники", price: 2500, about: "Беспроводные, 30 часов без зарядки" },
  { id: 2, title: "Лампа", price: 900, about: "Настольная, тёплый свет" },
  { id: 3, title: "Колонка", price: 3200, about: "Громкая и влагозащищённая" },
  { id: 4, title: "Uno", price: 450, about: "Карточная игра для компании" },
];
