// JavaScript #24 · Домашнее задание · Трекер расходов: решение
let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let filter = localStorage.getItem("filter") || "all";
console.log(expenses.length, filter);

const $ = (selector) => document.querySelector(selector);
const list = $("#list");
const total = $("#total");
const form = $("#form");

const save = () => {
  localStorage.setItem("expenses", JSON.stringify(expenses));
  localStorage.setItem("filter", filter);
};

const render = () => {
  $("#filter").value = filter;
  list.innerHTML = "";
  const visible = expenses.filter((e) => filter === "all" || e.category === filter);
  visible.forEach((e) => {
    const li = document.createElement("li");
    li.textContent = `${e.title}: ${e.amount} сом`;
    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.addEventListener("click", () => {
      expenses = expenses.filter((x) => x.id !== e.id);
      console.log(`− ${e.title}`);
      save();
      render();
    });
    li.append(del);
    list.append(li);
  });
  total.textContent = `Итого: ${visible.reduce((sum, e) => sum + e.amount, 0)} сом`;
  console.log(`Строк: ${list.children.length}. ${total.textContent}`);
};
render();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = $("#title").value.trim();
  const amount = Number($("#amount").value);
  if (!title || amount <= 0) {
    console.log("Ошибка: заполните поля");
    return;
  }
  const id = expenses.length ? expenses.at(-1).id + 1 : 1;
  const category = $("#category").value;
  expenses = [...expenses, { id, title, amount, category }];
  console.log(`+ ${title}`);
  form.reset();
  save();
  render();
});

$("#filter").addEventListener("input", () => {
  filter = $("#filter").value;
  save();
  render();
});

$("#stats").addEventListener("click", () => {
  const max = Math.max(...expenses.map((e) => e.amount));
  const top = expenses.find((e) => e.amount === max);
  console.log(top ? `Самая большая трата: ${top.title}, ${top.amount} сом` : "Расходов пока нет");
});

// БОНУС: очистить всё
$("#clear").addEventListener("click", () => {
  localStorage.removeItem("expenses");
  localStorage.removeItem("filter");
  expenses = [];
  filter = "all";
  render();
  console.log(localStorage.getItem("expenses"), localStorage.getItem("filter"));
});

// ОТВЕТЫ
// 1) localStorage хранит только строки: массив без JSON превратится в "[object Object]", и данные пропадут.
// 2) Данные лежат в одном месте, в массиве. render всегда рисует страницу из него, и они не расходятся.
// 3) F5 стирает переменные (память вкладки), а localStorage остаётся.
