// Типы — как отвечает API
export type Book = { id: number; title: string; author: string; rating: number; createdAt: string };
export type NewBook = Pick<Book, "title" | "author" | "rating">;
