// Срез каталога: запросы, кэш по категориям, селекторы
import { createAsyncThunk, createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";

export type Category = { id: string; title: string };
export type Product = { id: number; title: string; price: number };
type Status = "idle" | "loading" | "ok" | "error";
type CatalogState = {
  categories: Category[];
  selected: string | null;
  byCategory: Record<string, Product[]>;
  status: Record<string, Status>;
  errors: Record<string, string>;
};

const initialState: CatalogState = { categories: [], selected: null, byCategory: {}, status: {}, errors: {} };

export const fetchCategories = createAsyncThunk("catalog/fetchCategories", async () => {
  const r = await fetch("/categories.json");
  if (!r.ok) throw new Error("HTTP " + r.status);
  return (await r.json()) as Category[];
});

export const fetchProducts = createAsyncThunk<Product[], string, { rejectValue: string }>(
  "catalog/fetchProducts",
  async (cat, { rejectWithValue }) => {
    const r = await fetch("/products/" + cat + ".json");
    if (!r.ok) return rejectWithValue("Не удалось загрузить: " + cat);
    return (await r.json()) as Product[];
  },
  { condition: (cat, { getState }) => (getState() as RootState).catalog.status[cat] !== "ok" }
);

const catalogSlice = createSlice({
  name: "catalog",
  initialState,
  reducers: {
    selected(state, action: PayloadAction<string>) {
      state.selected = action.payload;
    },
    cacheCleared(state) {
      state.byCategory = {};
      state.status = {};
      state.errors = {};
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      })
      .addCase(fetchProducts.pending, (state, action) => {
        state.status[action.meta.arg] = "loading";
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.byCategory[action.meta.arg] = action.payload;
        state.status[action.meta.arg] = "ok";
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status[action.meta.arg] = "error";
        state.errors[action.meta.arg] = action.payload ?? "Ошибка";
      });
  },
});

export const { selected, cacheCleared } = catalogSlice.actions;
export default catalogSlice.reducer;

// ── БОНУС · СЧЁТЧИК И ЗНАЧОК ──
export const selectCachedCount = createSelector([(s: RootState) => s.catalog.byCategory], (by) =>
  Object.values(by).reduce((n, list) => n + list.length, 0)
);
export const selectIsLoading = (s: RootState) => Object.values(s.catalog.status).includes("loading");
