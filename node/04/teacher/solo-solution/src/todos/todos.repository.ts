// Слой данных — готовый файл: только хранить и доставать
export type Todo = { id: number; text: string; done: boolean };

let todos: Todo[] = [
  { id: 1, text: "Купить хлеб", done: false },
  { id: 2, text: "Сделать ДЗ", done: true },
];

export const todosRepository = {
  findAll: () => todos,
  findById: (id: number) => todos.find((t) => t.id === id),
  create(text: string) {
    const todo = { id: Math.max(0, ...todos.map((t) => t.id)) + 1, text, done: false };
    todos = [...todos, todo];
    return todo;
  },
  update(id: number, patch: Partial<Todo>) {
    todos = todos.map((t) => (t.id === id ? { ...t, ...patch, id } : t));
    return todos.find((t) => t.id === id);
  },
  remove(id: number) {
    todos = todos.filter((t) => t.id !== id);
  },
};
