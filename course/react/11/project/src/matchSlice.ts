// Срез матча: что хранится и как меняется
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Team = "home" | "away"; // хозяева и гости
type MatchState = { goals: Team[] }; // кто забивал, по порядку
const initialState: MatchState = { goals: [] };

// ▸ 1
const matchSlice = createSlice({
  name: "match",
  initialState,
  reducers: {
    goal(state, action: PayloadAction<Team>) {
      state.goals.push(action.payload);
    },
    undo(state) { state.goals.pop(); },
  },
});
export const { goal, undo } = matchSlice.actions;
export default matchSlice.reducer;
// ◂
