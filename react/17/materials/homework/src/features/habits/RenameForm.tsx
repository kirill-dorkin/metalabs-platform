// Переименование привычки
import { useState } from "react";
import type { Habit } from "../../shared/server";
import { useUpdateHabit } from "./api";

export function RenameForm({ habit }: { habit: Habit }) {
  const update = useUpdateHabit();
  const [title, setTitle] = useState(habit.title);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        update.mutate({ id: habit.id, title });
      }}
    >
      <input className="rename" value={title} onChange={(e) => setTitle(e.target.value)} />
      <button disabled={update.isPending}>Сохранить</button>
    </form>
  );
}
