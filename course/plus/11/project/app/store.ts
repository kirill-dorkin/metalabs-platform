// Готовый файл: книга лежит в файле wishes.json, первая строка самая новая
import { readFile, writeFile } from "node:fs/promises";

export type Wish = { id: number; text: string };

export async function readWishes(): Promise<Wish[]> {
  try {
    return JSON.parse(await readFile("wishes.json", "utf8"));
  } catch {
    return [{ id: 1, text: "Хочу, чтобы лето длилось шесть месяцев" }];
  }
}

export async function addWish(text: string): Promise<Wish> {
  const wishes = await readWishes();
  const wish = { id: wishes[0].id + 1, text };
  await writeFile("wishes.json", JSON.stringify([wish, ...wishes], null, 2));
  return wish;
}
