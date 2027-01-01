// Node.js #1 · Практика · Список дел в файле — решение
import { copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

console.log(typeof window, typeof process);

const file = "data/todos.json";
console.log(path.basename(file), path.extname(file));

type Todo = { id: number; text: string; done: boolean };

async function readSafe(name: string): Promise<Todo[]> {
  try {
    const text = await readFile(name, "utf8");
    return JSON.parse(text);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

async function readTodos(): Promise<Todo[]> {
  return readSafe("todos.json");
}

async function saveTodos(list: Todo[]) {
  await writeFile("todos.json", JSON.stringify(list, null, 2));
}

const todos = await readTodos();
console.log("Задач в файле: " + todos.length);
console.log("Нет файла → " + (await readSafe("nope.json")).length);

async function run(args: string[]) {
  const [command, ...rest] = args;
  const list = await readTodos();

  if (command === "list") {
    for (const t of list) console.log((t.done ? "✓" : "·") + " " + t.id + ". " + t.text);
  } else if (command === "add") {
    const text = rest.join(" ");
    const id = Math.max(0, ...list.map((t) => t.id)) + 1;
    await saveTodos([...list, { id, text, done: false }]);
    console.log("Добавлено: " + text);
  } else if (command === "done") {
    const id = Number(rest[0]);
    const todo = list.find((t) => t.id === id);
    if (!todo) return console.log("Нет задачи " + id);
    await saveTodos(list.map((t) => (t.id === id ? { ...t, done: true } : t)));
    console.log("Готово: " + todo.text);
  } else {
    console.log("Неизвестная команда: " + command);
  }
}

const args = process.argv.slice(2);
if (args.length) {
  await run(args);
} else {
  await copyFile("todos.start.json", "todos.json");
  await run(["add", "Позвонить", "маме"]);
  await run(["done", "1"]);
  await run(["list"]);
  await run(["fly"]);
}
