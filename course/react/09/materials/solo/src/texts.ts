// Словарь — готовый файл: import { texts, type Lang } from "./texts";
export type Lang = "ru" | "ky" | "en";

export const texts = {
  ru: { title: "Магазин", add: "В корзину", cart: "В корзине", lang: "Язык" },
  ky: { title: "Дүкөн", add: "Себетке", cart: "Себетте", lang: "Тил" },
  en: { title: "Shop", add: "Add to cart", cart: "In cart", lang: "Language" },
};

export type TextKey = keyof typeof texts.ru;
