// Стор — готов. Логгер печатает каждое действие: «→ menu/fetch/pending».
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import menuReducer from "./menuSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

export const store = configureStore({
  reducer: { menu: menuReducer },
  middleware: (getDefault) => getDefault().concat(logger),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
