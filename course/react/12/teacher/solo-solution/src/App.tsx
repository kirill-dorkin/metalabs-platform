// React #12 · Самостоятельно · Задачи на Redux — решение
import { useState } from "react";
import { changed, type Filter } from "./filterSlice";
import { useAppDispatch, useAppSelector } from "./hooks";
import { added, clearedDone, removed, selectLeft, selectVisible, toggled } from "./todosSlice";

function TodoForm() {
  const [text, setText] = useState("");
  const dispatch = useAppDispatch();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    dispatch(added(text.trim()));
    setText("");
  }

  return (
    <form className="row" onSubmit={submit}>
      <input placeholder="Новая задача" value={text} onChange={(e) => setText(e.target.value)} />
      <button>Добавить</button>
    </form>
  );
}

function TodoList() {
  const todos = useAppSelector(selectVisible);
  const dispatch = useAppDispatch();
  return (
    <ul>
      {todos.map((t) => (
        <li key={t.id} className={t.done ? "done" : ""}>
          <button className="secondary" onClick={() => dispatch(toggled(t.id))}>✓</button>
          <span>{t.text}</span>
          <button className="secondary" onClick={() => dispatch(removed(t.id))}>✕</button>
        </li>
      ))}
    </ul>
  );
}

const FILTERS: [Filter, string][] = [
  ["all", "Все"],
  ["active", "Активные"],
  ["done", "Готовые"],
];

function Filters() {
  const filter = useAppSelector((s) => s.filter);
  const left = useAppSelector(selectLeft);
  const dispatch = useAppDispatch();
  return (
    <>
      <div className="row">
        {FILTERS.map(([value, label]) => (
          <button key={value} className={filter === value ? "active" : ""} onClick={() => dispatch(changed(value))}>
            {label}
          </button>
        ))}
        <button className="secondary" onClick={() => dispatch(clearedDone())}>Удалить выполненные</button>
      </div>
      <p className="left">Осталось: {left}</p>
    </>
  );
}

export default function App() {
  return (
    <main>
      <h1>Задачи</h1>
      <TodoForm />
      <Filters />
      <TodoList />
    </main>
  );
}
