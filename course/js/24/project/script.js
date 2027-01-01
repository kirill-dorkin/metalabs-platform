// Готово заранее: привычки, квадраты ковра и функция paint, которая вышивает узор
const habits = [
  { name: "Вода", icon: "💧" },
  { name: "Зарядка", icon: "🏃" },
  { name: "Чтение", icon: "📖" },
  { name: "Код", icon: "🧩" },
];
const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

const line = (habit) => days.map((day) => `<button class="tile" type="button" value="${habit.name}-${day}" aria-label="${habit.name}, ${day}"></button>`).join("");
document.querySelector("#carpet").innerHTML = `<div class="row days"><b></b>${days.map((day) => `<i>${day}</i>`).join("")}</div>`
  + habits.map((habit) => `<div class="row"><b>${habit.icon} ${habit.name}</b>${line(habit)}</div>`).join("");

function paint(tile, on) {
  tile.classList.toggle("on", on);
  tile.setAttribute("aria-pressed", on);
}

const tiles = document.querySelectorAll(".tile");
document.querySelector("#total").textContent = tiles.length;
const count = document.querySelector("#count");
const user = document.querySelector("#user");
const record = document.querySelector("#record");
const btn = document.querySelector("#next");

// ▸ 1
const load = () => JSON.parse(localStorage.getItem("marks")) || [];
let marks = load();
// ◂

// ▸ 2
const render = () => {
  tiles.forEach((tile) => paint(tile, marks.includes(tile.value)));
  count.textContent = marks.length;
};
render();
// ◂

// ▸ 3
const save = () => localStorage.setItem("marks", JSON.stringify(marks));
tiles.forEach((tile) => {
  tile.addEventListener("click", () => {
    const id = tile.value;
    marks = marks.includes(id)
      ? marks.filter((m) => m !== id)
      : [...marks, id];
    save();
    render();
  });
});
// ◂

// ▸ 4
user.value = localStorage.getItem("name") || "";
user.addEventListener("input", () => {
  localStorage.setItem("name", user.value);
});
// ◂

// ▸ 5
let best = Number(localStorage.getItem("record")) || 0;
record.textContent = best;
btn.addEventListener("click", () => {
  best = Math.max(best, marks.length);
  localStorage.setItem("record", best);
  record.textContent = best;
  marks = [];
  save();
  render();
});
// ◂
