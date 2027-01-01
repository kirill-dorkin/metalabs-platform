// Срез товаров с распродажей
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
    saleStarted(state) {
      state.forEach((p) => {
        p.price = Math.round(p.price * 0.9);
      });
    },
  },
});

export const { priceChanged, saleStarted } = productsSlice.actions;
export default productsSlice.reducer;
