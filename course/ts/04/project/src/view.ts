// Готовая часть: рисует карточки, вкладки и план. Логику списка вы пишете в main.ts.
import type { Item, Evening } from "./data";

const byId = (id: string) => document.getElementById(id)!;

// карточка: эмодзи, название и подпись
function fill(card: HTMLElement, item: Item, text: string) {
  const emoji = document.createElement("span");
  emoji.textContent = item.emoji;
  const title = document.createElement("b");
  title.textContent = item.title;
  const note = document.createElement("small");
  note.textContent = text;
  card.replaceChildren(emoji, title, note);
}

// добавить карточку в список
export function addCard(item: Item, text: string) {
  const card = document.createElement("li");
  fill(card, item, text);
  byId("cards").append(card);
}

// убрать все карточки из списка
export function clearCards() {
  byId("cards").replaceChildren();
}

// добавить вкладку над списком
export function addTab(name: string, open: () => void) {
  const tab = document.createElement("button");
  tab.textContent = name;
  tab.addEventListener("click", () => {
    byId("tabs").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === tab));
    open();
  });
  byId("tabs").append(tab);
  if (byId("tabs").children.length === 1) tab.classList.add("on");
}

// открыть две большие карты; переворачивается только та, что поменялась
let shown: Partial<Evening> = {};
export function showPlan(plan: Evening) {
  if (plan.game !== shown.game) open(byId("game"), plan.game, "до " + plan.game.players + " человек");
  if (plan.food !== shown.food) open(byId("food"), plan.food, plan.food.price + " сом");
  shown = plan;
}
function open(card: HTMLElement, item: Item, text: string) {
  fill(card, item, text);
  card.classList.remove("open");
  void card.offsetWidth; // чтобы карта перевернулась ещё раз
  card.classList.add("open");
}

// добавить кнопку под планом
export function addButton(name: string, action: () => void) {
  const button = document.createElement("button");
  button.textContent = name;
  button.addEventListener("click", action);
  byId("buttons").append(button);
}
