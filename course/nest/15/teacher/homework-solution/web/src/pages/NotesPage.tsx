import { useQuery } from "@tanstack/react-query";
import { api } from "../api";

export default function NotesPage() {
  const notes = useQuery({ queryKey: ["notes"], queryFn: api.notes });
  return (
    <>
      <h1>Мои заметки</h1>
      {notes.isSuccess && notes.data.length === 0 && <p className="count">Заметок нет</p>}
      <ul className="notes">{notes.data?.map((n) => <li key={n.id}><span>{n.text}</span></li>)}</ul>
    </>
  );
}
