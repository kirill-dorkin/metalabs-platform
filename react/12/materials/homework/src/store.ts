// Стор — готов (с логгером). Шаг 10 ТЗ дописывает сохранение корзины.
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import cartReducer from "./cartSlice";
import productsReducer from "./productsSlice";
import userReducer from "./userSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

export const store = configureStore({
  reducer: { products: productsReducer, cart: cartReducer, user: userReducer },
  middleware: (getDefault) => getDefault().concat(logger),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
