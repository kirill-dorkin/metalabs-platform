// ▸ 4
import winner from "./score.js";
import { points } from "./score.js";
// ◂
// ▸ 2
import { throwDice } from "./dice.js";
import * as table from "./table.js";

const button = document.querySelector("#throw");
let you = [];
let bot = [];
button.addEventListener("click", () => {
  you = throwDice();
  bot = throwDice();
  table.showDice(you, bot);
});
// ◂

// ▸ 5
button.addEventListener("click", () => {
  table.showPoints(points(you), points(bot));
  table.showText(winner(points(you), points(bot)));
});
// ◂
