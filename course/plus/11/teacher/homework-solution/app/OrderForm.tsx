"use client";
import { useActionState } from "react";
import { send } from "./actions";

const empty = { model: "", problem: "" };

export default function OrderForm() {
  const [state, action, busy] = useActionState(send, { errors: empty, values: empty });
  return (
    <form action={action}>
      <input name="model" placeholder="Модель" aria-label="Модель" defaultValue={state.values.model} />
      <p role="alert">{state.errors.model}</p>
      <textarea name="problem" placeholder="Что сломалось" aria-label="Что сломалось" defaultValue={state.values.problem} />
      <p role="alert">{state.errors.problem}</p>
      <button disabled={busy}>{busy ? "Отправляем…" : "Отправить"}</button>
      <p>Вопросы: {process.env.NEXT_PUBLIC_PHONE}</p>
    </form>
  );
}
