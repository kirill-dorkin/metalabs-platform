// Стор — готов. Логгер печатает в консоль каждое действие: «→ cart/add».
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import cartReducer from "./cartSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

export const store = configureStore({
  reducer: { cart: cartReducer },
  middleware: (getDefault) => getDefault().concat(logger),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
