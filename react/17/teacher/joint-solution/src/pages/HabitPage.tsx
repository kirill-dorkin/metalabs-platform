// Страница одной привычки — данные из того же кэша
import { Link, useParams } from "react-router-dom";
import { useHabits } from "../features/habits/api";

export function HabitPage() {
  const { id } = useParams();
  const habit = useHabits((list) => list.find((h) => h.id === Number(id)));

  if (habit.isPending) return <p className="status">Загрузка…</p>;
  if (!habit.data) return <p className="muted">Привычка не найдена</p>;

  return (
    <>
      <h2>{habit.data.title}</h2>
      <p className="left">Осталось: {Math.max(0, habit.data.target - habit.data.done)}</p>
      <Link to="/">← Все привычки</Link>
    </>
  );
}
