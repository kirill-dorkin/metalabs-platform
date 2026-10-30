// Статистика: итоги, полоски, новая неделя
import { useState } from "react";
import { useHabits, useResetWeek } from "../features/habits/api";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { useTitle } from "../shared/hooks/useTitle";

export function StatsPage() {
  useTitle("Статистика");
  const habits = useHabits();
  const reset = useResetWeek();
  const [asking, setAsking] = useState(false);

  if (!habits.data) return <p className="status">Загрузка…</p>;
  const list = habits.data;
  const checks = list.reduce((s, h) => s + h.done, 0);
  const goals = list.filter((h) => h.done >= h.target).length;

  return (
    <>
      <h1>Статистика</h1>
      <p className="checks">Отметок за неделю: {checks}</p>
      <p className="goals">Выполнено целей: {goals} из {list.length}</p>
      {list.map((h) => {
        const pct = Math.min(100, Math.round((h.done / h.target) * 100));
        return (
          <div key={h.id} className="stat">
            <span>{h.title} — {pct}%</span>
            <div className="bar" style={{ width: pct + "%" }} />
          </div>
        );
      })}
      <button className="secondary" onClick={() => setAsking(true)}>Новая неделя</button>
      {asking && (
        <ConfirmDialog
          text="Обнулить все отметки?"
          onYes={() => reset.mutate(undefined, { onSuccess: () => setAsking(false) })}
          onNo={() => setAsking(false)}
        />
      )}
    </>
  );
}
