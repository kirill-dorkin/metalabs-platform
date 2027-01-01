// Страница дневника готова, с шапкой и кнопкой «Выйти»
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../api";
import { useAuth, useMe } from "../auth";

export default function DiaryPage() {
  const { logout } = useAuth();
  const me = useMe();
  const queryClient = useQueryClient();
  const entries = useQuery({ queryKey: ["entries"], queryFn: api.entries });
  const [text, setText] = useState("");
  const [mood, setMood] = useState(5);
  const add = useMutation({ mutationFn: () => api.addEntry(text, mood), onSuccess: () => { setText(""); queryClient.invalidateQueries({ queryKey: ["entries"] }); } });

  function submit(e: FormEvent) { e.preventDefault(); add.mutate(); }
  const list = entries.data ?? [];
  return (
    <main>
      <header>
        <span className="user">{me.data?.name}</span>
        <button onClick={() => logout()}>Выйти</button>
      </header>
      <h1>Мой дневник</h1>
      <form onSubmit={submit}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Как прошёл день?" />
        <select value={mood} onChange={(e) => setMood(Number(e.target.value))}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <button disabled={add.isPending}>Записать</button>
      </form>
      {add.isError && <p className="error">{add.error.message}</p>}
      {entries.isSuccess && list.length === 0 && <p className="count">Записей пока нет</p>}
      <ul className="entries">{list.map((e) => <li key={e.id}><span>{e.text}</span><b>{"☺".repeat(e.mood)}</b></li>)}</ul>
    </main>
  );
}
