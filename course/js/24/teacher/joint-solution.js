// JavaScript #24 · Практика урока · Список задач, который помнит — решение
function load() {
  return JSON.parse(localStorage.getItem("tasks")) || [];
}

let tasks = load();
console.log(tasks.length);

const list = document.querySelector("#list");
const counter = document.querySelector("#counter");
const form = document.querySelector("#form");
const input = document.querySelector("#title");
const clearBtn = document.querySelector("#clear");

function render() {
  list.innerHTML = "";
  tasks.forEach((t) => {
    const li = document.createElement("li");
    if (t.done) li.classList.add("done");
    const title = document.createElement("span");
    title.className = "title";
    title.textContent = t.title;
    title.addEventListener("click", () => toggle(t.id));
    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.addEventListener("click", () => remove(t.id));
    li.append(title, del);
    list.append(li);
  });
  counter.textContent = "Осталось: " + tasks.filter((t) => !t.done).length;
}

render();
console.log(counter.textContent);

function save() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  const id = tasks.length ? tasks[tasks.length - 1].id + 1 : 1;
  tasks = [...tasks, { id, title, done: false }];
  input.value = "";
  save();
  render();
  console.log("+ " + title);
});

function toggle(id) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  save();
  render();
  const t = tasks.find((t) => t.id === id);
  console.log(t.title + ": " + (t.done ? "готово" : "в работе"));
}

function remove(id) {
  const t = tasks.find((t) => t.id === id);
  tasks = tasks.filter((t) => t.id !== id);
  save();
  render();
  console.log("− " + t.title);
}

clearBtn.addEventListener("click", () => {
  const before = tasks.length;
  tasks = tasks.filter((t) => !t.done);
  save();
  render();
  console.log("Удалено выполненных: " + (before - tasks.length));
});
