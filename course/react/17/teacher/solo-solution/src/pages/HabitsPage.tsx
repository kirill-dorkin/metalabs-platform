// Список привычек — с фильтром в адресе
import { Link, useSearchParams } from "react-router-dom";
import { AddHabitForm } from "../features/habits/AddHabitForm";
import { useCheckIn, useHabits } from "../features/habits/api";

const FILTERS: [string, string][] = [
  ["all", "Все"],
  ["active", "В процессе"],
  ["done", "Выполнены"],
];

export function HabitsPage() {
  const [params, setParams] = useSearchParams();
  const show = params.get("show") ?? "all";
  const habits = useHabits();
  const check = useCheckIn();

  const visible = (habits.data ?? []).filter((h) =>
    show === "done" ? h.done >= h.target : show === "active" ? h.done < h.target : true
  );

  return (
    <>
      <h1>Мои привычки</h1>
      <AddHabitForm />
      <div className="row">
        {FILTERS.map(([value, label]) => (
          <button key={value} className={show === value ? "active" : "secondary"} onClick={() => setParams({ show: value })}>
            {label}
          </button>
        ))}
      </div>
      {habits.isPending && <p className="status">Загрузка…</p>}
      {habits.data && visible.length === 0 && <p className="empty">Здесь пока пусто</p>}
      <ul className="habits">
        {visible.map((h) => (
          <li key={h.id} className={h.done >= h.target ? "done" : ""}>
            <Link to={"/habits/" + h.id}>{h.title}</Link>
            <div className="row">
              <span className="progress">{h.done}/{h.target}</span>
              <button disabled={h.doneToday} onClick={() => check.mutate(h.id)}>✓</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
