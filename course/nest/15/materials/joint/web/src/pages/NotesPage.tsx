// Страница заметок — готова. ШАГ 3: шапка с именем и кнопкой «Выйти»
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "../api";

export default function NotesPage() {
  const queryClient = useQueryClient();
  const notes = useQuery({ queryKey: ["notes"], queryFn: api.notes });
  const [text, setText] = useState("");
  const add = useMutation({ mutationFn: api.addNote, onSuccess: () => { setText(""); queryClient.invalidateQueries({ queryKey: ["notes"] }); } });

  function submit(e: FormEvent) { e.preventDefault(); add.mutate(text); }
  return (
    <main>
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
