// Клиент API: шаг 1 по ТЗ в TASK.ts (файл в корне проекта)
import type { Page, Product } from "./types";

export const api = {
  // заглушка: пустая страница без запроса. Замените её в шаге 1
  products: async (page: number): Promise<Page<Product>> => ({ items: [], total: 0, page, pages: 1 }),
};
