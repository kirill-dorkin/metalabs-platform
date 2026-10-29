// Срез пользователей: два thunk-а, rejectWithValue, condition
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { RootState } from "./store";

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

export const fetchUsers = createAsyncThunk("users/fetchAll", async () => {
  const r = await fetch("/users.json");
  if (!r.ok) throw new Error("HTTP " + r.status);
  return (await r.json()) as User[];
});

export const fetchUser = createAsyncThunk<UserDetails, number, { rejectValue: string }>(
  "users/fetchOne",
  async (id, { rejectWithValue }) => {
    const r = await fetch("/users/" + id + ".json");
    if (!r.ok) return rejectWithValue("Пользователь " + id + " не найден");
    return (await r.json()) as UserDetails;
  },
  { condition: (id, { getState }) => (getState() as RootState).users.current?.id !== id }
);

const usersSlice = createSlice({
  name: "users",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.list = action.payload;
        state.status = "ok";
      })
      .addCase(fetchUsers.rejected, (state) => {
        state.status = "error";
      })
      .addCase(fetchUser.pending, (state) => {
        state.detailsStatus = "loading";
        state.detailsError = null;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.current = action.payload;
        state.detailsStatus = "ok";
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.current = null;
        state.detailsStatus = "error";
        state.detailsError = action.payload ?? "Ошибка";
      });
  },
});

export default usersSlice.reducer;
