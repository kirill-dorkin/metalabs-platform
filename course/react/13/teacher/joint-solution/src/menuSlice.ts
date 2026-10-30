// Срез меню — thunk и три состояния
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export type Drink = { id: number; title: string; price: number };
type Status = "idle" | "loading" | "ok" | "error";
type MenuState = { items: Drink[]; status: Status; error: string | null };

const initialState: MenuState = { items: [], status: "idle", error: null };

export const fetchMenu = createAsyncThunk("menu/fetch", async (file: string) => {
  const r = await fetch("/" + file);
  if (!r.ok) throw new Error("HTTP " + r.status);
  return (await r.json()) as Drink[];
});

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMenu.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchMenu.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "ok";
      })
      .addCase(fetchMenu.rejected, (state, action) => {
        state.status = "error";
        state.error = action.error.message ?? "Ошибка";
      });
  },
});

export default menuSlice.reducer;
