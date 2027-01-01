// Срез корзины. Начало файла готово, остальное пишете вы
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import { loggedOut } from "./userSlice";

// в корзине только номер товара и количество: название и цена лежат в товарах
type CartLine = { id: number; qty: number };
const initialState: CartLine[] = [];

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    added(state, action: PayloadAction<number>) {
      const line = state.find((l) => l.id === action.payload);
      if (line) line.qty += 1;
      else state.push({ id: action.payload, qty: 1 });
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loggedOut, () => initialState);
  },
});

export const { added } = cartSlice.actions;
export default cartSlice.reducer;

export const selectCount = (s: RootState) =>
  s.cart.reduce((sum, line) => sum + line.qty, 0);

export const selectLines = (s: RootState) =>
  s.cart.map((line) => {
    const product = s.products.find((p) => p.id === line.id);
    return {
      title: product?.title ?? "Нет в продаже",
      qty: line.qty,
      sum: (product?.price ?? 0) * line.qty,
    };
  });

export const selectTotal = (s: RootState) =>
  selectLines(s).reduce((sum, line) => sum + line.sum, 0);

export const selectDelivery = (s: RootState) => {
  if (s.cart.length === 0 || selectTotal(s) >= 5000) return 0;
  return 300;
};
