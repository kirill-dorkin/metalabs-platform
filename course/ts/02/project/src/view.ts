// Готовая часть: рисует витрину. Типы и пары кроссовок вы пишете в main.ts.
type Paint = { body: string; sole: string; stripe: string };

const byId = (id: string) => document.getElementById(id)!;
let current = "";

// передать цвета в стили: кроссовок в style.css берёт их из переменных
function setColors(element: HTMLElement, colors: Paint) {
  element.style.setProperty("--body", colors.body);
  element.style.setProperty("--sole", colors.sole);
  element.style.setProperty("--stripe", colors.stripe);
}

// отметить на полке пару, которая сейчас на витрине
function markPair() {
  byId("shelf").querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.textContent === current));
  });
}

// раскрасить большой кроссовок и комнату
export function paint(colors: Paint) {
  setColors(document.body, colors);
  document.body.dataset.ready = "yes";
}

// написать номер, название и цену; прежнее сообщение и размер сбросить
export function priceTag(id: number, name: string, price: number) {
  current = name;
  byId("name").textContent = name;
  byId("name").style.setProperty("--letters", String(Math.max(name.length, 4)));
  byId("price").textContent = "№ " + id + " · " + price.toLocaleString("ru-RU") + " сом";
  byId("sizes").querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", "false"));
  say("");
  markPair();
}

// приклеить наклейку; пустая строка: наклейки нет
export function sticker(text: string) {
  byId("sticker").textContent = text;
}

// поставить маленькую пару на полку
export function addPair(name: string, colors: Paint, action: () => void) {
  const button = document.createElement("button");
  button.innerHTML = '<svg viewBox="0 0 430 250" aria-hidden="true"><use href="#shoe" /></svg><span></span>';
  button.querySelector("span")!.textContent = name;
  setColors(button, colors);
  button.addEventListener("click", action);
  byId("shelf").append(button);
  markPair();
}

// показать размеры: те, которых нет, перечёркнуты
export function showSizes(sizes: Record<string, number>, action: (size: string) => void) {
  for (const size in sizes) {
    const button = document.createElement("button");
    button.textContent = size;
    button.className = sizes[size] > 0 ? "" : "none";
    button.addEventListener("click", () => {
      byId("sizes").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      action(size);
    });
    byId("sizes").append(button);
  }
}

// написать сообщение под витриной
export function say(text: string) {
  byId("message").textContent = text;
}
