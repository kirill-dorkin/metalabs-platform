// Срез каталога, начало. Типы и начальное состояние готовы.
// Запросы, редьюсеры и селекторы пишете вы, шаг за шагом
import { createSlice } from "@reduxjs/toolkit";

export type Category = { id: string; title: string };
export type Product = { id: number; title: string; price: number };
type Status = "idle" | "loading" | "ok" | "error";
type CatalogState = {
  categories: Category[];
  selected: string | null;                 // id выбранной категории
  byCategory: Record<string, Product[]>;   // товары по id категории: это и есть кэш
  status: Record<string, Status>;          // статус загрузки по id категории
  errors: Record<string, string>;          // текст ошибки по id категории
};

const initialState: CatalogState = { categories: [], selected: null, byCategory: {}, status: {}, errors: {} };

const catalogSlice = createSlice({
  name: "catalog",
  initialState,
  reducers: {},
});

export default catalogSlice.reducer;
