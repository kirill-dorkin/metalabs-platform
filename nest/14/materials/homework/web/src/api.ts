// Клиент API — ШАГ 1 по ТЗ в TASK.ts (в корне проекта): ApiError, request, api.products
import type { Page, Product } from "./types";

export const api = {
  products: async (page: number, _q: string): Promise<Page<Product>> => ({ items: [], total: 0, page, pages: 1 }), // ШАГ 1
};
