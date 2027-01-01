// React #16 · Самостоятельно · Заметки с сервером — решение
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { addNote, deleteNote, getNotes, updateNote, type Note } from "./server";

function Counter() {
  const count = useQuery({ queryKey: ["notes"], queryFn: getNotes, select: (d) => d.length });
  return <p className="count">Заметок: {count.data ?? 0}</p>;
}

export default function App() {
  const queryClient = useQueryClient();
  const notes = useQuery({ queryKey: ["notes"], queryFn: getNotes });
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["notes"] });

  const add = useMutation({ mutationFn: addNote, onSuccess: invalidate });

  const pin = useMutation({
    mutationFn: updateNote,
    onMutate: async (note) => {
      await queryClient.cancelQueries({ queryKey: ["notes"] });
      const prev = queryClient.getQueryData<Note[]>(["notes"]);
      queryClient.setQueryData<Note[]>(["notes"], (old) => old?.map((n) => (n.id === note.id ? { ...n, pinned: !n.pinned } : n)));
      return { prev };
    },
    onError: (_e, _p, ctx) => queryClient.setQueryData(["notes"], ctx?.prev),
    onSettled: invalidate,
  });

  const rename = useMutation({
    mutationFn: updateNote,
    onSuccess: (updated) => {
      queryClient.setQueryData<Note[]>(["notes"], (old) => old?.map((n) => (n.id === updated.id ? updated : n)));
      setEditingId(null);
    },
  });

  const remove = useMutation({ mutationFn: deleteNote, onSuccess: invalidate });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    add.mutate(text, { onSuccess: () => setText("") });
  }

  const sorted = [...(notes.data ?? [])].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <main>
      <h1>Заметки</h1>
      <Counter />
      <form className="row" onSubmit={submit}>
        <input placeholder="Новая заметка" value={text} onChange={(e) => setText(e.target.value)} />
        <button disabled={add.isPending}>Добавить</button>
      </form>
      {add.isError && <p className="error">{add.error.message}</p>}
      <ul className="notes">
        {sorted.map((n) => {
          const saving = remove.isPending && remove.variables === n.id;
          return (
            <li key={n.id} className={(n.pinned ? "pinned " : "") + (saving ? "saving" : "")}>
              {editingId === n.id ? (
                <>
                  <input className="edit" value={editText} onChange={(e) => setEditText(e.target.value)} />
                  <button onClick={() => rename.mutate({ id: n.id, text: editText })}>Сохранить</button>
                </>
              ) : (
                <span>{n.text}</span>
              )}
              <div className="row">
                <button className="secondary" onClick={() => pin.mutate({ id: n.id, pinned: !n.pinned })}>📌</button>
                <button className="secondary" onClick={() => { setEditingId(n.id); setEditText(n.text); }}>✎</button>
                <button className="secondary" disabled={saving} onClick={() => remove.mutate(n.id)}>✕</button>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
