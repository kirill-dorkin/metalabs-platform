import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "./api";
import type { Task } from "./types";

export default function App() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["tasks"] });
  const tasks = useQuery({ queryKey: ["tasks"], queryFn: api.tasks });
  const [title, setTitle] = useState("");

  const add = useMutation({ mutationFn: api.addTask, onSuccess: () => { setTitle(""); refresh(); } });
  const toggle = useMutation({ mutationFn: (t: Task) => api.updateTask(t.id, { done: !t.done }), onSuccess: refresh });
  const remove = useMutation({ mutationFn: api.removeTask, onSuccess: refresh });

  function submit(e: FormEvent) {
    e.preventDefault();
    add.mutate(title);
  }

  const list = tasks.data ?? [];
  return (
    <main>
      <h1>Задачи команды</h1>
      {tasks.isPending && <p className="loading">Загрузка…</p>}
      {tasks.isError && <p className="error">Сервер недоступен: {tasks.error.message}</p>}
      <form onSubmit={submit}>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Новая задача" />
        <button disabled={add.isPending}>Добавить</button>
      </form>
      {add.isError && <p className="error">{add.error.message}</p>}
      <ul className="tasks">
        {list.map((t) => (
          <li key={t.id} className={t.done ? "done" : ""}>
            <input type="checkbox" checked={t.done} onChange={() => toggle.mutate(t)} />
            <span>{t.title}</span>
            <button onClick={() => remove.mutate(t.id)}>✕</button>
          </li>
        ))}
      </ul>
      <p className="count">Готово: {list.filter((t) => t.done).length} из {list.length}</p>
    </main>
  );
}
