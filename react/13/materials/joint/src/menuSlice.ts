// Срез меню — заготовка. Шаги 1–2 ТЗ дописывают сюда thunk и extraReducers.
import { createSlice } from "@reduxjs/toolkit";

export type Drink = { id: number; title: string; price: number };
type Status = "idle" | "loading" | "ok" | "error";
type MenuState = { items: Drink[]; status: Status; error: string | null };

const initialState: MenuState = { items: [], status: "idle", error: null };

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {},
});

export default menuSlice.reducer;
