// Срез каталога — заготовка. Шаги ТЗ дописывают сюда thunk-и, редьюсеры и селекторы.
import { createSlice } from "@reduxjs/toolkit";

export type Category = { id: string; title: string };
export type Product = { id: number; title: string; price: number };
type Status = "idle" | "loading" | "ok" | "error";
type CatalogState = {
  categories: Category[];
  selected: string | null;
  byCategory: Record<string, Product[]>;   // кэш: категория → товары
  status: Record<string, Status>;          // статус загрузки каждой категории
  errors: Record<string, string>;
};

const initialState: CatalogState = { categories: [], selected: null, byCategory: {}, status: {}, errors: {} };

const catalogSlice = createSlice({
  name: "catalog",
  initialState,
  reducers: {},
});

export default catalogSlice.reducer;
