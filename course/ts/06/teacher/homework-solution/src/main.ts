// TypeScript #6 · Домашнее задание · Прокат велосипедов: решение
import type { Bike } from "./types";
import { isBike, loadBikes } from "./api";

// шаг 1
function $<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error("Нет элемента " + selector);
  return el;
}
const list = $<HTMLDivElement>("#bikes");
console.log(list.id);

// шаг 2
console.log(isBike({ id: 1, model: "Тест", kind: "горный", price: 100 }), isBike(null));

// шаг 3
let bikes: Bike[] = [];
async function init(): Promise<void> {
  bikes = await loadBikes();
  render(); // шаг 4
}
init();

// шаги 4–6
let taken: Bike[] = [];
const kind = $<HTMLSelectElement>("#kind");

function render(): void {
  list.innerHTML = "";
  for (const b of bikes) {
    if (kind.value !== "all" && b.kind !== kind.value) continue; // шаг 6
    const card = document.createElement("article");
    card.className = "card";
    card.textContent = b.model + ", " + b.price + " сом в час";
    const button = document.createElement("button");
    button.textContent = taken.includes(b) ? "Вернуть" : "Взять";
    button.addEventListener("click", () => toggle(b));
    card.append(button);
    list.append(card);
  }
  console.log("Карточек: " + list.children.length + ". У вас: " + taken.length);
}

function toggle(b: Bike): void {
  taken = taken.includes(b) ? taken.filter((x) => x.id !== b.id) : [...taken, b];
  render();
}

kind.addEventListener("change", render);

// шаг 7
const hours = $<HTMLInputElement>("#hours");

$<HTMLFormElement>("#trip").addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  const time = Number(hours.value);
  const sum = taken.reduce((s, b) => s + b.price, 0) * time;
  const text = time > 0 ? "К оплате: " + (time >= 3 ? sum * 0.9 : sum) + " сом" : "Введите часы больше 0";
  $<HTMLParagraphElement>("#answer").textContent = text;
  console.log(text);
});

// ОТВЕТЫ
// 1) Элемента с таким селектором может не быть. Один раз проверяем ($ бросает ошибку), дальше тип без null.
// 2) Тип это обещание для редактора. Во время работы сервер может прислать что угодно, битое отсеивает функция-страж.
// 3) Vite только стирает типы и не проверяет их. Ошибки показывают редактор и команда npm run check.

// ── БОНУС ──
type BikeForm = Omit<Bike, "id">;

const model = $<HTMLInputElement>("#model");
const price = $<HTMLInputElement>("#price");
const newKind = $<HTMLSelectElement>("#newKind");

$<HTMLFormElement>("#add").addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  // в списке newKind только эти три значения
  const form: BikeForm = { model: model.value.trim(), price: Number(price.value), kind: newKind.value as "горный" | "городской" | "детский" };
  if (!form.model || form.price <= 0) {
    console.log("Заполните название и цену");
    return;
  }
  const id = Math.max(0, ...bikes.map((b) => b.id)) + 1;
  bikes = [...bikes, { ...form, id }];
  console.log("Добавлен: " + form.model + ", id " + id);
  render();
});
