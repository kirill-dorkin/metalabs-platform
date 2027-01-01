// Срез корзины: selectLines через createSelector
import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import { loggedOut } from "./userSlice";

export type CartLine = { id: number; qty: number };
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
    removed(state, action: PayloadAction<number>) {
      return state.filter((l) => l.id !== action.payload);
    },
    cleared() {
      return [];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loggedOut, () => []);
  },
});

export const { added, removed, cleared } = cartSlice.actions;
export default cartSlice.reducer;

export const selectLines = createSelector([(s: RootState) => s.cart, (s: RootState) => s.products], (cart, products) =>
  cart.map((line) => {
    const product = products.find((p) => p.id === line.id);
    return {
      id: line.id,
      title: product?.title ?? "Нет в продаже",
      qty: line.qty,
      sum: (product?.price ?? 0) * line.qty,
    };
  })
);
export const selectTotal = (s: RootState) => selectLines(s).reduce((sum, l) => sum + l.sum, 0);
export const selectDelivery = (s: RootState) => {
  if (s.cart.length === 0 || selectTotal(s) >= 5000) return 0;
  return 300;
};
