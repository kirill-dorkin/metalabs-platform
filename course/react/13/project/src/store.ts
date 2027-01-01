// Стор готов: новости и журнал действий для пульта
import { configureStore } from "@reduxjs/toolkit";
import logReducer from "./logSlice";
import newsReducer from "./newsSlice";

export const store = configureStore({ reducer: { news: newsReducer, log: logReducer } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
