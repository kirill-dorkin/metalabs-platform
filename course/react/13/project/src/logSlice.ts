// Журнал готов: запоминает имена действий, которые отправил запрос новостей. Их показывает пульт
import { createSlice } from "@reduxjs/toolkit";

const initialState: string[] = [];

const logSlice = createSlice({
  name: "log",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addDefaultCase((state, action) => {
      if (String(action.type).startsWith("news/")) state.push(action.type);
    });
  },
});

export default logSlice.reducer;
