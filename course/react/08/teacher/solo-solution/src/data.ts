// Фильмы — готовый файл: import { movies } from "./data";
export type Movie = { id: number; title: string; year: number };

export const movies: Movie[] = [
  { id: 1, title: "Интерстеллар", year: 2014 },
  { id: 2, title: "1+1", year: 2011 },
  { id: 3, title: "Зелёная миля", year: 1999 },
  { id: 4, title: "Начало", year: 2010 },
];
