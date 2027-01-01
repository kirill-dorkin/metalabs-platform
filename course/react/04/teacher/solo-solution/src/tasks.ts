// Задачи готовы, этот файл не меняем.
export type Task = { id: number; title: string; done: boolean };

export const initialTasks: Task[] = [
  { id: 1, title: "Купить хлеб", done: true },
  { id: 2, title: "Сделать ДЗ", done: false },
  { id: 3, title: "Позвонить бабушке", done: false },
];
