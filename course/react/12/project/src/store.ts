// Стор готов: в нём один срез, голосование
import { configureStore } from "@reduxjs/toolkit";
import voteReducer from "./voteSlice";

export const store = configureStore({ reducer: { vote: voteReducer } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
