// Типы готовы: те же поля, что в ответах API
export type Product = { id: number; name: string; price: number; createdAt: string };
export type NewProduct = Pick<Product, "name" | "price">;
// одна страница списка
export type Page<T> = { items: T[]; total: number; page: number; pages: number };
