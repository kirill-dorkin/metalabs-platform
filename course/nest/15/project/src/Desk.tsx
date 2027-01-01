// Стойка: гость называет имя и получает карту
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { checkIn } from "./api";
import { KeyRack } from "./Art";
import { savePass, type Pass } from "./pass";
import { useSession } from "./session";

export default function Desk() {
  const { pass } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [name, setName] = useState("");
  const enter = useMutation({ mutationFn: () => checkIn(name), onSuccess: welcome });

  // карта выдана
  function welcome(pass: Pass) {
    savePass(pass);
    // ▸ 5
    const to = params.get("to") ?? "/";
    navigate(to, { replace: true });
    // ◂
  }

  return (
    <section className="desk">
      <KeyRack />
      {pass ? (
        <p className="ready">{pass.name}, карта ваша. Выбирайте этаж</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); enter.mutate(); }}>
          <label htmlFor="name">Добрый вечер! Ваше имя?</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Айдай" maxLength={14} autoComplete="off" />
          <button disabled={enter.isPending}>Получить карту</button>
          <p className="error" role="alert">{enter.error?.message}</p>
        </form>
      )}
    </section>
  );
}
