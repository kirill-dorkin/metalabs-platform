import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../api";
import { useAuth, useMe } from "../auth";

export default function NotesPage() {
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const me = useMe(); // уже в кэше — RequireAuth загрузил, второго запроса не будет
  const notes = useQuery({ queryKey: ["notes"], queryFn: api.notes });
  const [text, setText] = useState("");
  const add = useMutation({ mutationFn: api.addNote, onSuccess: () => { setText(""); queryClient.invalidateQueries({ queryKey: ["notes"] }); } });

  function submit(e: FormEvent) { e.preventDefault(); add.mutate(text); }
  return (
    <main>
      <header>
        <span className="user">{me.data?.name}</span>
        <button onClick={() => logout()}>Выйти</button>
      </header>
      <h1>Мои заметки</h1>
      <form onSubmit={submit}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Новая заметка" />
        <button disabled={add.isPending}>Добавить</button>
      </form>
      {add.isError && <p className="error">{add.error.message}</p>}
      <ul className="notes">{notes.data?.map((n) => <li key={n.id}><span>{n.text}</span></li>)}</ul>
    </main>
  );
}
