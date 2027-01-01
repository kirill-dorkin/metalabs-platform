// Срез новостей: что хранится и как меняется, когда приходит ответ
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export type News = { id: number; time: string; title: string; text: string; art: string };
type NewsState = {
  items: News[];
  page: number; // сколько страниц уже загрузили
  status: "idle" | "loading" | "ok" | "error";
};

const initialState: NewsState = { items: [], page: 0, status: "idle" };

// ▸ 1
export const fetchNews = createAsyncThunk(
  "news/fetch",
  async (page: number) => {
    const res = await fetch("/news-" + page + ".json");
    if (!res.ok) throw new Error("HTTP " + res.status);
    return (await res.json()) as News[];
  }
);
// ◂

const newsSlice = createSlice({
  name: "news",
  initialState,
  reducers: {},
  // сюда приходят действия, которые отправил запрос
  extraReducers: (builder) => {
    // ▸ 3
    builder
      .addCase(fetchNews.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchNews.fulfilled, (state, action) => {
        state.items = [...state.items, ...action.payload];
        state.page += 1;
        state.status = "ok";
      })
      .addCase(fetchNews.rejected, (state) => {
        state.status = "error";
      });
    // ◂
  },
});

export default newsSlice.reducer;
