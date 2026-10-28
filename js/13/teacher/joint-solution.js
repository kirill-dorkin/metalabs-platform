// JavaScript #13 · Вместе · Список задач — решение
const tasks = [
  { id: 1, title: "Купить хлеб", done: true },
  { id: 2, title: "Сделать ДЗ", done: false },
  { id: 3, title: "Позвонить бабушке", done: false },
];

const task = tasks.find((t) => t.id === 2);
console.log(task.title);

console.log(tasks.find((t) => t.id === 9)?.title);

console.log(tasks.findIndex((t) => t.id === 3));

console.log(tasks.some((t) => t.done), tasks.every((t) => t.done));

const copy = [...tasks];
copy.push({ id: 4, title: "Погулять", done: false });
console.log(tasks.length, copy.length);

const added = [...tasks, { id: 4, title: "Погулять", done: false }];
console.log(added.length, added[added.length - 1].title);

const updated = tasks.map((t) => (t.id === 2 ? { ...t, done: true } : t));
console.log(updated[1].done, tasks[1].done);

const left = tasks.filter((t) => t.id !== 1);
console.log(left.map((t) => t.title).join(", "));
