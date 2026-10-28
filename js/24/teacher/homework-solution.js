// JavaScript #24 · Домашнее задание · Трекер расходов — решение
let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let filter = localStorage.getItem("filter") || "all";
console.log(expenses.length, filter);

const $ = (s) => document.querySelector(s);
const list = $("#list");
const totalEl = $("#total");
const filterEl = $("#filter");

function save() {
  localStorage.setItem("expenses", JSON.stringify(expenses));
  localStorage.setItem("filter", filter);
}
const sum = (items) => items.reduce((s, e) => s + e.amount, 0);
const visible = () => expenses.filter((e) => filter === "all" || e.category === filter);

function render() {
  filterEl.value = filter;
  list.innerHTML = "";
  visible().forEach(({ id, title, amount }) => {
    const li = document.createElement("li");
    li.textContent = title + " — " + amount + " сом";
    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.addEventListener("click", () => remove(id));
    li.append(del);
    list.append(li);
  });
  totalEl.textContent = "Итого: " + sum(visible()) + " сом";
}
render();
console.log(totalEl.textContent);

$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const title = $("#title").value.trim();
  const amount = Number($("#amount").value);
  if (!title || !(amount > 0)) {
    console.log("Ошибка: заполните поля");
    return;
  }
  const id = expenses.length ? expenses[expenses.length - 1].id + 1 : 1;
  expenses = [...expenses, { id, title, amount, category: $("#category").value }];
  save();
  render();
  $("#title").value = "";
  $("#amount").value = "";
  console.log("+ " + title + " (итого: " + sum(expenses) + ")");
});

filterEl.addEventListener("change", () => {
  filter = filterEl.value;
  save();
  render();
  console.log(filter + ": " + visible().length);
});

function remove(id) {
  const item = expenses.find((e) => e.id === id);
  expenses = expenses.filter((e) => e.id !== id);
  save();
  render();
  console.log("− " + item.title);
}

$("#stats").addEventListener("click", () => {
  const byCat = expenses.reduce((acc, e) => ({ ...acc, [e.category]: (acc[e.category] || 0) + e.amount }), {});
  const top = Object.keys(byCat).reduce((a, b) => (byCat[b] > byCat[a] ? b : a));
  console.log("Больше всего: " + top);
});

$("#clear").addEventListener("click", () => {
  localStorage.removeItem("expenses");
  localStorage.removeItem("filter");
  expenses = [];
  filter = "all";
  render();
  console.log("Очищено");
});

// ОТВЕТЫ
// 1) localStorage хранит только строки: массив без JSON превратится в "[object Object]" и данные пропадут.
// 2) Состояние — единственный источник правды: render всегда рисует страницу из данных, и они не расходятся.
// 3) F5 стирает переменные (память вкладки), а localStorage остаётся.
