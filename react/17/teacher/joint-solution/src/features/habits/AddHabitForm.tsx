// Форма новой привычки
import { useState } from "react";
import { useAddHabit } from "./api";

export function AddHabitForm() {
  const add = useAddHabit();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("7");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    add.mutate(
      { title, target: Number(target) },
      {
        onSuccess: () => {
          setTitle("");
          setTarget("7");
        },
      }
    );
  }

  return (
    <>
      <form onSubmit={submit}>
        <input placeholder="Новая привычка" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input type="number" min={1} max={7} value={target} onChange={(e) => setTarget(e.target.value)} />
        <button disabled={add.isPending}>Добавить</button>
      </form>
      {add.isError && <p className="error">{add.error.message}</p>}
    </>
  );
}
