import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Camp } from "./Art";
import NoteCard from "./NoteCard";
import ServerPanel from "./ServerPanel";
import { addNote, getNotes } from "./server";

export default function App() {
  const queryClient = useQueryClient();
  const notes = useQuery({ queryKey: ["book", "notes"], queryFn: getNotes });
  const [text, setText] = useState("");

  // сервер принял запись: здесь книга узнаёт, что она устарела
  function refresh() {
    // ▸ 3
    queryClient.invalidateQueries({ queryKey: ["book"] });
    // ◂
  }

  // ▸ 1
  const add = useMutation({
    mutationFn: addNote,
    onSuccess: refresh,
  });
  // ◂

  return (
    <main>
      <header>
        <Camp />
        <h1>Гостевая книга</h1>
        <p>Юрточный лагерь на Сон-Куле. Высота 3016 метров, связи нет, звёзды есть</p>
      </header>
      <ServerPanel />
      <section className="book">
        // ▸ 2
        <form onSubmit={(e) => {
          e.preventDefault();
          add.mutate(text, { onSuccess: () => setText("") });
        }}>
          <input value={text} onChange={(e) => setText(e.target.value)}
            placeholder="Что запомнилось?" />
          <button disabled={add.isPending}>Записать</button>
          {add.isError && <p className="error">{add.error.message}</p>}
        </form>
        // ◂
        <ul>
          {notes.data?.map((note) => (
            <NoteCard key={note.id} note={note} />
          ))}
        </ul>
      </section>
    </main>
  );
}
