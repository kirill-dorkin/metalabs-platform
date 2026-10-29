// Стор задач — с сохранением в localStorage
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import filterReducer, { type Filter } from "./filterSlice";
import todosReducer, { type Todo } from "./todosSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

// сохранённое состояние — с явным типом (JSON.parse возвращает any)
type Saved = { todos: Todo[]; filter: Filter };
const saved = localStorage.getItem("todos-app");

export const store = configureStore({
  reducer: { todos: todosReducer, filter: filterReducer },
  middleware: (getDefault) => getDefault().concat(logger),
  preloadedState: saved ? (JSON.parse(saved) as Saved) : undefined,
});

store.subscribe(() => localStorage.setItem("todos-app", JSON.stringify(store.getState())));

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
