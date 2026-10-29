// Общие типы проекта — готовый файл: import type { Movie, Genre } from "./types";
export type Genre = "drama" | "comedy" | "sci-fi";
export type Movie = { id: number; title: string; year: number; genre: Genre; rating: number; about: string };
export type Status = "loading" | "ok" | "error";

export const GENRES: [Genre, string][] = [
  ["drama", "Драма"],
  ["comedy", "Комедия"],
  ["sci-fi", "Фантастика"],
];
