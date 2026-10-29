// Стор — готов. Логгер печатает каждое действие: «→ catalog/fetchProducts/pending».
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import catalogReducer from "./catalogSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

export const store = configureStore({
  reducer: { catalog: catalogReducer },
  middleware: (getDefault) => getDefault().concat(logger),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
