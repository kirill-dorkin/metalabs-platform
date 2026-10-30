// Форма новой привычки
import { useState } from "react";
import { useToast } from "../../shared/toast";
import { useAddHabit } from "./api";

export function AddHabitForm() {
  const add = useAddHabit();
  const { show } = useToast();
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
          show("Привычка добавлена");
        },
        onError: (e) => show(e.message, "error"),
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
    </>
  );
}
