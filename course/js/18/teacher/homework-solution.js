// JavaScript #18 · Домашнее задание · Список задач: решение
let tasks = [
  { title: "Купить хлеб", done: false },
  { title: "Сделать ДЗ", done: true },
  { title: "Позвонить маме", done: false },
];
console.log(tasks.length);

const list = document.querySelector("#tasks");
const stats = document.querySelector("#stats");
const input = document.querySelector("#taskInput");

const renderTask = (task) => {
  const li = document.createElement("li");
  const span = document.createElement("span");
  span.textContent = task.title;
  if (task.done) li.classList.add("done");
  span.addEventListener("click", () => {
    task.done = !task.done;
    li.classList.toggle("done", task.done);
    console.log(task.title + ": " + task.done);
    updateStats();
  });
  li.append(span);
  list.append(li);
};
tasks.forEach(renderTask);
console.log(list.querySelectorAll("li").length);

const updateStats = () => {
  const all = list.querySelectorAll("li").length;
  const done = list.querySelectorAll("li.done").length;
  stats.textContent = "Выполнено: " + done + " из " + all;
  console.log(stats.textContent);
};
updateStats();

document.querySelector("#addTask").addEventListener("click", () => {
  const title = input.value.trim();
  if (!title) {
    console.log("Пустая задача");
    return;
  }
  const task = { title: title, done: false };
  tasks.push(task);
  renderTask(task);
  input.value = "";
  console.log("Новая: " + title + ", всего " + tasks.length);
  updateStats();
});

document.querySelector("#clearDone").addEventListener("click", () => {
  list.querySelectorAll("li.done").forEach((li) => li.remove());
  tasks = tasks.filter((task) => !task.done);
  console.log("Осталось в массиве: " + tasks.length);
  updateStats();
});

// ОТВЕТЫ
// 1) createElement создаёт элемент в памяти; на странице он появляется только после append в элемент документа.
// 2) В начале файла задач на странице ещё нет, querySelector вернёт null. Внутри renderTask под рукой и сама задача, и её li.
// 3) Массив это главные данные: если убрать строку только со страницы, при следующей отрисовке из массива она вернётся.

// БОНУС · ВАЖНАЯ ЗАДАЧА (у ученика эти строки могут стоять в конце обработчика добавления)
document.querySelector("#addTask").addEventListener("click", () => {
  const last = list.querySelector("li:last-child");
  if (last && last.textContent.startsWith("!")) {
    list.prepend(last);
    console.log("Первая: " + list.querySelector("li").textContent);
  }
});
