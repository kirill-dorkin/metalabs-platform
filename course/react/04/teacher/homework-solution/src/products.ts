// Товары магазина готовы, этот файл не меняем.
export type Product = { id: number; title: string; price: number; inStock: boolean };

export const initialProducts: Product[] = [
  { id: 1, title: "Наушники", price: 2500, inStock: true },
  { id: 2, title: "Чайник", price: 1800, inStock: false },
  { id: 3, title: "Колонка", price: 3200, inStock: true },
  { id: 4, title: "Лампа", price: 1000, inStock: true },
  { id: 5, title: "Uno", price: 450, inStock: true },
  { id: 6, title: "Шахматы", price: 900, inStock: false },
];
