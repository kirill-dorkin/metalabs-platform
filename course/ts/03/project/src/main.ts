import "./style.css";
import { openBox, show, say, addButton, onCat } from "./view";

// ▸ 1
type Color = "ginger" | "gray" | "black";
const color: Color = "ginger";
openBox(color);
// ◂

// ▸ 2
type State =
  | { mood: "sleep"; hours: number }
  | { mood: "eat"; food: string }
  | { mood: "happy" }
  | { mood: "angry" };
let state: State = { mood: "sleep", hours: 8 };
show(state.mood);
// ◂

// ▸ 3
function talk(s: State): string {
  switch (s.mood) {
    case "sleep": return "Сплю ещё " + s.hours + " ч";
    case "eat": return "Ем " + s.food;
    case "happy": return "Мур-мур";
    case "angry": return "Не буди меня!";
    default:
      const check: never = s;
      return check;
  }
}
say(talk(state));
// ◂

// ▸ 4
function change(next: State) {
  state = next;
  show(state.mood);
  say(talk(state));
}
addButton("Покормить", () => change({ mood: "eat", food: "рыбку" }));
addButton("Спать", () => change({ mood: "sleep", hours: 3 }));
// ◂

// ▸ 5
onCat(() => {
  if (state.mood === "sleep") change({ mood: "angry" });
  else change({ mood: "happy" });
});
// ◂
