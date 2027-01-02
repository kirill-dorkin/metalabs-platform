"use client";
import { useActionState } from "react";
import { finish } from "./actions";

export default function Finish({ id }: { id: number }) {
  const [error, action] = useActionState(finish, "");
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="password" name="code" placeholder="Код мастера" aria-label="Код мастера" />
      <button>Готово</button>
      <p role="alert">{error}</p>
    </form>
  );
}
