// Стор — готов. Логгер печатает каждое действие: «→ users/fetchAll/pending».
import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import usersReducer from "./usersSlice";

const logger: Middleware = () => (next) => (action) => {
  if (isAction(action)) console.log("→ " + action.type);
  return next(action);
};

export const store = configureStore({
  reducer: { users: usersReducer },
  middleware: (getDefault) => getDefault().concat(logger),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
