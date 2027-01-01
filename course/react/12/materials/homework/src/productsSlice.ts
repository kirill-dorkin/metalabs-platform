// Срез товаров из прошлого урока (готов). Шаг 9 ТЗ добавляет сюда редьюсер.
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Product = { id: number; title: string; price: number };

const initialState: Product[] = [
  { id: 1, title: "Наушники", price: 2500 },
  { id: 2, title: "Лампа", price: 900 },
  { id: 3, title: "Колонка", price: 3200 },
  { id: 4, title: "Uno", price: 450 },
];

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    priceChanged(state, action: PayloadAction<{ id: number; price: number }>) {
      const p = state.find((x) => x.id === action.payload.id);
      if (p) p.price = action.payload.price;
    },
  },
});

export const { priceChanged } = productsSlice.actions;
export default productsSlice.reducer;
