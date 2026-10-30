// Срез фильтра — из прошлого урока (готов)
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Filter = "all" | "active" | "done";

const filterSlice = createSlice({
  name: "filter",
  initialState: "all" as Filter,
  reducers: {
    changed(_state, action: PayloadAction<Filter>) {
      return action.payload;
    },
  },
});

export const { changed } = filterSlice.actions;
export default filterSlice.reducer;
