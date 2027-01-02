"use client";
import { useActionState } from "react";
import { makeWish } from "./actions";

// ▸ 5
export default function WishForm() {
  const [problem, send, busy] = useActionState(makeWish, "");
  return (
    <form action={send}>
      <input name="text" placeholder="Хочу..." aria-label="Желание" />
      <button disabled={busy}>Загадать</button>
      <p role="alert">{problem}</p>
    </form>
  );
}
// ◂
