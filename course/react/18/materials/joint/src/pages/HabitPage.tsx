// Страница одной привычки: переименовать, цель, удалить
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDeleteHabit, useHabits, useUpdateHabit } from "../features/habits/api";
import { RenameForm } from "../features/habits/RenameForm";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { useTitle } from "../shared/hooks/useTitle";

export function HabitPage() {
  const { id } = useParams();
  const habit = useHabits((list) => list.find((h) => h.id === Number(id)));
  const update = useUpdateHabit();
  const remove = useDeleteHabit();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  useTitle(habit.data?.title ?? "Привычка");

  if (habit.isPending) return <p className="status">Загрузка…</p>;
  if (habit.isError) return <p className="error">Не удалось загрузить привычки</p>;
  if (!habit.data) return <p className="muted">Привычка не найдена</p>;
  const h = habit.data;

  return (
    <>
      <h2>{h.title}</h2>
      <p className="left">Осталось: {Math.max(0, h.target - h.done)}</p>
      <RenameForm habit={h} />
      <div className="row">
        <button className="secondary" disabled={h.target <= 1} onClick={() => update.mutate({ id: h.id, target: h.target - 1 })}>−</button>
        <p className="target">Цель: {h.target} в неделю</p>
        <button className="secondary" disabled={h.target >= 7} onClick={() => update.mutate({ id: h.id, target: h.target + 1 })}>+</button>
      </div>
      <div className="row">
        <Link to="/">← Все привычки</Link>
        <button className="secondary" onClick={() => setAsking(true)}>Удалить привычку</button>
      </div>
      {asking && (
        <ConfirmDialog
          text={"Удалить «" + h.title + "»?"}
          onYes={() => remove.mutate(h.id, { onSuccess: () => navigate("/") })}
          onNo={() => setAsking(false)}
        />
      )}
    </>
  );
}
