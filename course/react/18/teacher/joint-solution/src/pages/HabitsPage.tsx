// Список привычек: фильтр и сортировка в адресе, поиск с задержкой
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AddHabitForm } from "../features/habits/AddHabitForm";
import { useCheckIn, useHabits } from "../features/habits/api";
import { useDebounce } from "../shared/hooks/useDebounce";
import { Skeleton } from "../shared/Skeleton";
import { useTitle } from "../shared/hooks/useTitle";

const FILTERS: [string, string][] = [
  ["all", "Все"],
  ["active", "В процессе"],
  ["done", "Выполнены"],
];

export function HabitsPage() {
  useTitle("Мои привычки");
  const [params, setParams] = useSearchParams();
  const show = params.get("show") ?? "all";
  const byProgress = params.get("sort") === "progress";
  const [query, setQuery] = useState("");
  const search = useDebounce(query, 300);
  const habits = useHabits();
  const check = useCheckIn();

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  const filtered = (habits.data ?? [])
    .filter((h) => (show === "done" ? h.done >= h.target : show === "active" ? h.done < h.target : true))
    .filter((h) => h.title.toLowerCase().includes(search.toLowerCase()));
  const visible = byProgress ? [...filtered].sort((a, b) => b.done / b.target - a.done / a.target) : filtered;

  return (
    <>
      <h1>Мои привычки</h1>
      <AddHabitForm />
      <input placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="row">
        {FILTERS.map(([value, label]) => (
          <button key={value} className={show === value ? "active" : "secondary"} onClick={() => setParam("show", value)}>
            {label}
          </button>
        ))}
        <button className={byProgress ? "active" : "secondary"} onClick={() => setParam("sort", byProgress ? null : "progress")}>
          По прогрессу
        </button>
      </div>
      {habits.isPending && <Skeleton rows={3} />}
      {habits.isError && <p className="error">Не удалось загрузить привычки</p>}
      {habits.data && visible.length === 0 && <p className="empty">Здесь пока пусто</p>}
      <ul className="habits">
        {visible.map((h) => (
          <li key={h.id} className={h.done >= h.target ? "done" : ""}>
            <Link to={"/habits/" + h.id}>{h.title}</Link>
            <div className="row">
              <span className="progress">{h.done}/{h.target}</span>
              <button aria-label={"Отметить «" + h.title + "»"} disabled={h.doneToday} onClick={() => check.mutate(h.id)}>✓</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
