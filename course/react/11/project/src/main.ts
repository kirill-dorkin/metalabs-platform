import "./style.css";
import { configureStore } from "@reduxjs/toolkit";
import type { Team } from "./matchSlice";
import { teams } from "./teams";
import "./view"; // готовая часть: рисует табло
import { onClick, showLeader, showScore, showStore } from "./view";

// ▸ 2
import matchReducer, { goal, undo } from "./matchSlice";

const store = configureStore({ reducer: { match: matchReducer } });
type RootState = ReturnType<typeof store.getState>;
showStore(store);
// ◂

// ▸ 3
onClick("home", () => store.dispatch(goal("home")));
onClick("away", () => store.dispatch(goal("away")));
onClick("undo", () => store.dispatch(undo()));
// ◂

// ▸ 4
const selectScore = (s: RootState, team: Team) =>
  s.match.goals.filter((t) => t === team).length;
store.subscribe(() => {
  const s = store.getState();
  showScore(selectScore(s, "home"), selectScore(s, "away"));
});
// ◂

// ▸ 5
const selectLeader = (s: RootState) => {
  const diff = selectScore(s, "home") - selectScore(s, "away");
  if (diff === 0) return "Ничья";
  return "Впереди " + (diff > 0 ? teams.home : teams.away);
};
store.subscribe(() => showLeader(selectLeader(store.getState())));
// ◂
