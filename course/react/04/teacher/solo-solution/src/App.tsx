// React #4 · Самостоятельно · Список дел — решение
import { useState } from "react";

type Task = { id: number; title: string; done: boolean };
type Show = "all" | "active" | "done";

const initialTasks: Task[] = [
  { id: 1, title: "Купить хлеб", done: true },
  { id: 2, title: "Сделать ДЗ", done: false },
  { id: 3, title: "Позвонить бабушке", done: false },
];

type TaskItemProps = { task: Task; onToggle: (id: number) => void; onRemove: (id: number) => void };

function TaskItem({ task, onToggle, onRemove }: TaskItemProps) {
  return (
    <li className={task.done ? "done" : ""}>
      <span>{task.title}</span>
      <button onClick={() => onToggle(task.id)}>✓</button>
      <button onClick={() => onRemove(task.id)}>✕</button>
    </li>
  );
}

export default function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [show, setShow] = useState<Show>("all");

  const visible = tasks.filter((t) => (show === "all" ? true : show === "done" ? t.done : !t.done));
  const left = tasks.filter((t) => !t.done).length;

  const toggle = (id: number) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  function remove(id: number) {
    const t = tasks.find((x) => x.id === id);
    setTasks(tasks.filter((x) => x.id !== id));
    console.log("Удалено: " + t?.title);
  }

  function add() {
    const id = Math.max(0, ...tasks.map((t) => t.id)) + 1;
    setTasks([...tasks, { id, title: "Новая задача", done: false }]);
    console.log("Добавлено: id " + id);
  }

  return (
    <main>
      <h1>Дела</h1>
      <div className="row">
        <button className={show === "all" ? "active" : ""} onClick={() => setShow("all")}>Все</button>
        <button className={show === "active" ? "active" : ""} onClick={() => setShow("active")}>Активные</button>
        <button className={show === "done" ? "active" : ""} onClick={() => setShow("done")}>Готовые</button>
        <button onClick={add}>+ Задача</button>
      </div>
      {visible.length === 0 ? (
        <p className="empty">Список пуст</p>
      ) : (
        <ul>
          {visible.map((t) => (
            <TaskItem key={t.id} task={t} onToggle={toggle} onRemove={remove} />
          ))}
        </ul>
      )}
      <p className="left">Осталось: {left}</p>
    </main>
  );
}
