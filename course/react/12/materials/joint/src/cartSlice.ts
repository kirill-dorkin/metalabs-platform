// Срез корзины — из прошлого урока (готов). Шаги 6 и 8 ТЗ дописывают сюда редьюсеры.
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";

export type Drink = { id: number; title: string; price: number };
type CartItem = Drink & { qty: number };
type CartState = { items: CartItem[]; promo: string | null };

const initialState: CartState = { items: [], promo: null };

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    add(state, action: PayloadAction<Drink>) {
      const item = state.items.find((i) => i.id === action.payload.id);
      if (item) item.qty += 1;
      else state.items.push({ ...action.payload, qty: 1 });
    },
    remove(state, action: PayloadAction<number>) {
      state.items = state.items.filter((i) => i.id !== action.payload);
    },
    applyPromo(state, action: PayloadAction<string>) {
      state.promo = action.payload;
    },
  },
});

export const { add, remove, applyPromo } = cartSlice.actions;
export default cartSlice.reducer;

export const selectItems = (s: RootState) => s.cart.items;
export const selectCount = (s: RootState) => s.cart.items.reduce((sum, i) => sum + i.qty, 0);
export const selectTotal = (s: RootState) => {
  const sum = s.cart.items.reduce((acc, i) => acc + i.qty * i.price, 0);
  return s.cart.promo === "KOFE10" ? sum * 0.9 : sum;
};
