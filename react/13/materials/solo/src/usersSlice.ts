// Срез пользователей — заготовка. Шаги ТЗ дописывают сюда thunk-и и extraReducers.
import { createSlice } from "@reduxjs/toolkit";

export type User = { id: number; name: string };
export type UserDetails = User & { email: string; city: string };
type Status = "idle" | "loading" | "ok" | "error";
type UsersState = {
  list: User[];
  status: Status;
  current: UserDetails | null;
  detailsStatus: Status;
  detailsError: string | null;
};

const initialState: UsersState = { list: [], status: "idle", current: null, detailsStatus: "idle", detailsError: null };

const usersSlice = createSlice({
  name: "users",
  initialState,
  reducers: {},
});

export default usersSlice.reducer;
