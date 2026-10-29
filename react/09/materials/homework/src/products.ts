// Товары — готовый файл: import { products, type Product } from "./products";
export type Product = { id: number; title: string; price: number };

export const products: Product[] = [
  { id: 1, title: "Наушники", price: 2500 },
  { id: 2, title: "Лампа", price: 900 },
  { id: 3, title: "Колонка", price: 3200 },
  { id: 4, title: "Uno", price: 450 },
];
