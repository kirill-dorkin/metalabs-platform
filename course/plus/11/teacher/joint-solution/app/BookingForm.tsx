"use client";
import { useActionState } from "react";
import { book } from "./actions";

export default function BookingForm({ times }: { times: string[] }) {
  const [state, send, busy] = useActionState(book, { error: "", name: "" });
  return (
    <form action={send}>
      <input name="name" placeholder="Ваше имя" aria-label="Ваше имя" defaultValue={state.name} />
      <select name="time" aria-label="Время">
        {times.map((time) => <option key={time}>{time}</option>)}
      </select>
      <button disabled={busy}>{busy ? "Записываем…" : "Записаться"}</button>
      <p role="alert">{state.error}</p>
    </form>
  );
}
