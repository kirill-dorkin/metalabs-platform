// Список привычек
import { Link } from "react-router-dom";
import { AddHabitForm } from "../features/habits/AddHabitForm";
import { useCheckIn, useHabits } from "../features/habits/api";

export function HabitsPage() {
  const habits = useHabits();
  const check = useCheckIn();

  return (
    <>
      <h1>Мои привычки</h1>
      <AddHabitForm />
      {habits.isPending && <p className="status">Загрузка…</p>}
      <ul className="habits">
        {habits.data?.map((h) => (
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
