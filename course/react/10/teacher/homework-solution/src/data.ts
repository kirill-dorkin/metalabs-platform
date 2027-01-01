// 5000 книг, файл готов: import { books, type Book } from "./data";
export type Book = { id: number; title: string; author: string };

const TITLES = ["Сказки", "Горы", "Космос", "Рецепты"];
const AUTHORS = ["Асанова", "Петров", "Горин", "Ким", "Сатаров"];

export const books: Book[] = Array.from({ length: 5000 }, (_, i) => ({
  id: i + 1,
  // среди последних книг вместо сказок 20 легенд
  title: (i >= 4920 && i % 4 === 0 ? "Легенды" : TITLES[i % TITLES.length]) + " " + (i + 1),
  author: AUTHORS[i % AUTHORS.length],
}));
