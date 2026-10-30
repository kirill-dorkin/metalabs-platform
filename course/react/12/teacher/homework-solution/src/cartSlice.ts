// Срез корзины — с decreased и createSelector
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
    decreased(state, action: PayloadAction<number>) {
      const line = state.find((l) => l.id === action.payload);
      if (!line) return;
      // последний — убрать (вернуть новый массив), иначе — уменьшить в черновике
      if (line.qty === 1) return state.filter((l) => l.id !== action.payload);
      line.qty -= 1;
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

export const { added, decreased, removed, cleared } = cartSlice.actions;
export default cartSlice.reducer;

export const selectLines = createSelector([(s: RootState) => s.cart, (s: RootState) => s.products], (cart, products) =>
  cart.flatMap((l) => {
    const p = products.find((x) => x.id === l.id);
    return p ? [{ id: l.id, title: p.title, qty: l.qty, sum: p.price * l.qty }] : [];
  })
);
export const selectTotal = (s: RootState) => selectLines(s).reduce((sum, l) => sum + l.sum, 0);
export const selectCount = (s: RootState) => s.cart.reduce((sum, l) => sum + l.qty, 0);
