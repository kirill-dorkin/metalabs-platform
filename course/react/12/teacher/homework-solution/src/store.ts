// Стор магазина. ── БОНУС · КОРЗИНА ПОСЛЕ F5 ── дописаны saved, preloadedState и subscribe
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import cartReducer, { type CartLine } from "./cartSlice";
import productsReducer from "./productsSlice";
import userReducer from "./userSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

const saved = localStorage.getItem("cart");

export const store = configureStore({
  reducer: { products: productsReducer, cart: cartReducer, user: userReducer },
  middleware: (getDefault) => getDefault().concat(logger),
  preloadedState: saved ? { cart: JSON.parse(saved) as CartLine[] } : undefined,
});

store.subscribe(() => localStorage.setItem("cart", JSON.stringify(store.getState().cart)));

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
