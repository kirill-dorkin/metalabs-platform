// JavaScript #18 · Домашнее задание · Список задач — решение
let tasks = [
  { title: "Купить хлеб", done: false },
  { title: "Сделать ДЗ", done: true },
  { title: "Позвонить маме", done: false },
];
console.log(tasks.length);

const list = document.querySelector("#tasks");
const stats = document.querySelector("#stats");
const input = document.querySelector("#taskInput");

const updateStats = () => {
  const done = list.querySelectorAll("li.done").length;
  const all = list.querySelectorAll("li").length;
  stats.textContent = "Выполнено: " + done + " из " + all;
};

const renderTask = (task) => {
  const li = document.createElement("li");
  const span = document.createElement("span");
  span.textContent = task.title;
  li.append(span);
  if (task.done) li.classList.add("done");
  span.addEventListener("click", () => {
    task.done = !task.done;
    li.classList.toggle("done", task.done);
    updateStats();
    console.log(task.title + ": " + task.done);
  });
  list.append(li);
};
tasks.forEach(renderTask);
console.log(list.querySelectorAll("li").length);

updateStats();
console.log(stats.textContent);

document.querySelector("#addTask").addEventListener("click", () => {
  const title = input.value.trim();
  if (!title) {
    console.log("Пустая задача");
    return;
  }
  const task = { title, done: false };
  tasks.push(task);
  renderTask(task);
  updateStats();
  input.value = "";
  console.log("Новая: " + title);
});

document.querySelector("#clearDone").addEventListener("click", () => {
  list.querySelectorAll("li.done").forEach((li) => li.remove());
  tasks = tasks.filter((t) => !t.done);
  updateStats();
  console.log("Осталось: " + list.querySelectorAll("li").length);
  console.log(stats.textContent);
});

// ОТВЕТЫ
// 1) createElement создаёт элемент в памяти; на странице он появляется только после append в элемент документа.
// 2) При создании обработчик «знает» свой li и свою задачу; позже искать элементы через querySelector неудобно, а до создания их нет.
// 3) Массив — источник правды: если удалить только со страницы, при следующей отрисовке задачи вернутся.
