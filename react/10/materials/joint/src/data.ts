// 2000 товаров — готовый файл: import { products, type Product } from "./data";
export type Product = { id: number; title: string; price: number };

const NAMES = ["Лампа", "Чайник", "Колонка", "Наушники"];

export const products: Product[] = Array.from({ length: 2000 }, (_, i) => ({
  id: i + 1,
  title: NAMES[i % NAMES.length] + " " + (i + 1),
  price: 300 + ((i * 37) % 3000),
}));
