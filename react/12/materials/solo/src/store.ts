// Стор — готов. Логгер печатает каждое действие. Шаг 8 ТЗ дописывает сохранение.
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import filterReducer from "./filterSlice";
import todosReducer from "./todosSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

export const store = configureStore({
  reducer: { todos: todosReducer, filter: filterReducer },
  middleware: (getDefault) => getDefault().concat(logger),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
