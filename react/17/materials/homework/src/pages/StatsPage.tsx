// Статистика — вычисления через select
import { useHabits } from "../features/habits/api";

export function StatsPage() {
  const stats = useHabits((list) => ({
    checks: list.reduce((s, h) => s + h.done, 0),
    goals: list.filter((h) => h.done >= h.target).length,
    total: list.length,
  }));

  if (!stats.data) return <p className="status">Загрузка…</p>;

  return (
    <>
      <h1>Статистика</h1>
      <p className="checks">Отметок за неделю: {stats.data.checks}</p>
      <p className="goals">Выполнено целей: {stats.data.goals} из {stats.data.total}</p>
    </>
  );
}
