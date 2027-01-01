// Срез задач — из прошлого урока (готов). Шаги 3 и 7 ТЗ дописывают сюда.
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";

export type Todo = { id: number; text: string; done: boolean };

const initialState: Todo[] = [];

const todosSlice = createSlice({
  name: "todos",
  initialState,
  reducers: {
    added(state, action: PayloadAction<string>) {
      state.push({ id: Math.max(0, ...state.map((t) => t.id)) + 1, text: action.payload, done: false });
    },
    toggled(state, action: PayloadAction<number>) {
      const todo = state.find((t) => t.id === action.payload);
      if (todo) todo.done = !todo.done;
    },
    removed(state, action: PayloadAction<number>) {
      return state.filter((t) => t.id !== action.payload);
    },
  },
});

export const { added, toggled, removed } = todosSlice.actions;
export default todosSlice.reducer;

export const selectVisible = (s: RootState) =>
  s.todos.filter((t) => (s.filter === "all" ? true : s.filter === "done" ? t.done : !t.done));
