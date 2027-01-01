// Готово заранее: записки семьи и элементы страницы
const notes = [
  { text: "Кто съел мой йогурт?", color: "pink" },
  { text: "Сегодня плов. Ужин в 19:00", color: "green" },
  { text: "Кот уже ел. Не верьте ему!", color: "blue" },
];
const board = document.querySelector("#board");
const form = document.querySelector("#form");
const textInput = document.querySelector("#text");

// Рисует один стикер. Код шагов 1, 3 и 4 стоит внутри этой функции
const renderSticker = (item) => {
  // ▸ 1
  const li = document.createElement("li");
  li.textContent = item.text;
  li.className = item.color;
  board.append(li);
  // ◂

  // ▸ 3
  const off = document.createElement("button");
  off.textContent = "Снять";
  off.addEventListener("click", () => li.remove());
  li.append(off);
  // ◂

  // ▸ 4
  const up = document.createElement("button");
  up.textContent = "Наверх";
  up.addEventListener("click", () => board.prepend(li));
  li.append(up);
  // ◂
};

// Самый первый стикер
renderSticker({ text: "Пишите друг другу здесь!", color: "yellow" });

// ▸ 2
notes.forEach(renderSticker);
// ◂

// ▸ 5
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const color = document.querySelector("[name=color]:checked").value;
  const item = { text: textInput.value.trim(), color: color };
  notes.push(item);
  renderSticker(item);
  form.reset();
});
// ◂
