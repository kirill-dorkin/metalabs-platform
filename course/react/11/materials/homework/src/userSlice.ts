// Срез покупателя. Готовый файл: образец для ваших срезов, менять его не нужно
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

type UserState = { name: string | null };
const initialState: UserState = { name: null };

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    loggedIn(state, action: PayloadAction<string>) {
      state.name = action.payload;
    },
    loggedOut(state) {
      state.name = null;
    },
  },
});

export const { loggedIn, loggedOut } = userSlice.actions;
export default userSlice.reducer;
