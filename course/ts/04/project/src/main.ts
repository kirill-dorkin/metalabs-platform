import "./style.css";
import { games, food, type Game, type Item, type Evening } from "./data";
import { addCard, clearCards, addTab, addButton, showPlan } from "./view";

// ▸ 1
type GameInfo = (game: Game) => string;
const players: GameInfo = (g) => "до " + g.players + " человек";
games.forEach((g) => addCard(g, players(g)));
// ◂

// ▸ 2
function showList<T extends Item>(items: T[], info: (item: T) => string) {
  clearCards();
  items.forEach((item) => addCard(item, info(item)));
}
addTab("Игры", () => showList(games, players));
addTab("Еда", () => showList(food, (f) => f.price + " сом"));
// ◂

// ▸ 3
function randomOf<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
let plan: Evening = { game: randomOf(games), food: randomOf(food) };
showPlan(plan);
// ◂

// ▸ 4
function change(changes: Partial<Evening>): void {
  plan = { ...plan, ...changes };
  showPlan(plan);
}
addButton("Другая игра", () => change({ game: randomOf(games) }));
addButton("Другая еда", () => change({ food: randomOf(food) }));
// ◂
