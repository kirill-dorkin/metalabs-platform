// Готовая часть: рисует табло и включает кнопки. Стор и селекторы вы пишете в matchSlice.ts и main.ts.
import { emblems, teams } from "./teams";

type Button = "home" | "away" | "undo" | "reset";

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const sides = ["home", "away"] as const;

for (const side of sides) {
  find(`#team-${side} b`).textContent = teams[side];
  find(`#team-${side} .emblem`).textContent = emblems[side];
  find("#" + side).setAttribute("aria-label", "Гол! " + teams[side]);
}

// цифра табло: семь полосок, у каждой цифры горят свои
const across = (y: number) => `8,${y} 12,${y - 4} 34,${y - 4} 38,${y} 34,${y + 4} 12,${y + 4}`;
const down = (x: number, y: number) => `${x},${y + 2} ${x + 4},${y + 6} ${x + 4},${y + 28} ${x},${y + 32} ${x - 4},${y + 28} ${x - 4},${y + 6}`;
const bars = [across(6), down(40, 6), down(40, 40), across(74), down(6, 40), down(6, 6), across(40)];
const lit = ["012345", "12", "01346", "01236", "1256", "02356", "023456", "012", "0123456", "012356"];

const digit = (d: string) =>
  `<svg viewBox="0 0 46 80">${bars.map((points, i) => `<polygon points="${points}"${lit[Number(d)].includes(String(i)) ? ' class="on"' : ""} />`).join("")}</svg>`;
const number = (n: number) => `<span class="number">${[...String(n)].map(digit).join("")}</span>`;

// запустить движение заново, даже если прошлое не закончилось
function play(element: HTMLElement) {
  element.classList.remove("goal");
  void element.offsetWidth;
  element.classList.add("goal");
}

let before = [0, 0];

// счёт на табло; кто забил, у того подпрыгивает эмблема
export function showScore(home: number, away: number) {
  const box = find("#score");
  box.innerHTML = number(home) + `<i></i>` + number(away);
  box.classList.toggle("long", home > 9 || away > 9);
  box.setAttribute("aria-label", home + " : " + away);
  [home, away].forEach((n, i) => { if (n > before[i]) play(find("#team-" + sides[i])); });
  before = [home, away];
}

// строка под счётом: кто впереди
export function showLeader(text: string) {
  find("#leader").textContent = text;
}

// состояние стора текстом: сразу и после каждого действия
export function showStore(store: { getState(): unknown; subscribe(listener: () => void): unknown }) {
  const box = find("#state");
  const print = () => {
    box.textContent = JSON.stringify(store.getState()).replaceAll(",", ", ");
    box.scrollTop = box.scrollHeight;
  };
  store.subscribe(print);
  print();
}

// включить кнопку и сказать, что делать по нажатию
export function onClick(id: Button, action: () => void) {
  const button = find("#" + id) as HTMLButtonElement;
  button.disabled = false;
  button.addEventListener("click", action);
}

showScore(0, 0);
