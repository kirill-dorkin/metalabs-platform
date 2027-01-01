// Срез задач — с createSelector и clearedDone
import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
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
    clearedDone(state) {
      return state.filter((t) => !t.done);
    },
  },
});

export const { added, toggled, removed, clearedDone } = todosSlice.actions;
export default todosSlice.reducer;

export const selectVisible = createSelector([(s: RootState) => s.todos, (s: RootState) => s.filter], (todos, filter) =>
  todos.filter((t) => (filter === "all" ? true : filter === "done" ? t.done : !t.done))
);
export const selectLeft = (s: RootState) => s.todos.filter((t) => !t.done).length;
