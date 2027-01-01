// Срез голосования готов: лайки каждого кота и открыто ли голосование
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { cats } from "./cats";
import type { RootState } from "./store";

type VoteState = { likes: Record<string, number>; open: boolean };

const initialState: VoteState = { likes: {}, open: true };
for (const cat of cats) initialState.likes[cat.id] = 0;

const voteSlice = createSlice({
  name: "vote",
  initialState,
  reducers: {
    liked(state, action: PayloadAction<string>) {
      state.likes[action.payload] += 1;
    },
    finished(state) {
      state.open = false;
    },
  },
});

export const { liked, finished } = voteSlice.actions;
export default voteSlice.reducer;

export const selectLikes = (s: RootState) => s.vote.likes;
export const selectTotal = (s: RootState) => Object.values(s.vote.likes).reduce((sum, n) => sum + n, 0);
