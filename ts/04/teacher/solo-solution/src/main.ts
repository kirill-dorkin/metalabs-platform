// TypeScript #4 · Самостоятельно · Помощники для задач — решение
interface Task { id: number; title: string; done: boolean; priority: "low" | "high" }
const tasks: Task[] = [
  { id: 1, title: "Купить хлеб", done: true, priority: "low" },
  { id: 2, title: "Сделать ДЗ", done: false, priority: "high" },
  { id: 3, title: "Позвонить бабушке", done: false, priority: "high" },
];
const users = [{ id: 1, name: "Айдай" }, { id: 2, name: "Эмир" }];

type Check = (t: Task) => boolean;
const isDone: Check = (t) => t.done;
console.log(tasks.filter(isDone).length);

function printTask(t: Task): void {
  console.log((t.done ? "[x] " : "[ ] ") + t.title);
}
printTask(tasks[0]);

function last<T>(items: T[]): T | undefined {
  return items[items.length - 1];
}
console.log(last(tasks)?.title);

function findById<T extends { id: number }>(items: T[], id: number): T | undefined {
  return items.find((item) => item.id === id);
}
console.log(findById(tasks, 2)?.title);
console.log(findById(users, 2)?.name);

function updateTask(t: Task, changes: Partial<Task>): Task {
  return { ...t, ...changes };
}
console.log(updateTask(tasks[1], { done: true }).done, tasks[1].done);

type Preview = Pick<Task, "id" | "title">;
function toPreview(t: Task): Preview {
  return { id: t.id, title: t.title };
}
console.log(tasks.map(toPreview).map((p) => p.id + ". " + p.title).join(" | "));

function countBy<T>(items: T[], test: (item: T) => boolean): number {
  return items.filter(test).length;
}
console.log(countBy(tasks, (t) => t.priority === "high"));
