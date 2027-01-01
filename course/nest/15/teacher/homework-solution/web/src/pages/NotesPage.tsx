import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";

export default function NotesPage() {
  const queryClient = useQueryClient();
  const notes = useQuery({ queryKey: ["notes"], queryFn: api.notes });
  const remove = useMutation({
    mutationFn: api.removeNote,
    // и после отказа: заметку могли удалить в другой вкладке
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });

  return (
    <>
      <h1>Мои заметки</h1>
      {remove.isError && <p className="error">{remove.error.message}</p>}
      {notes.isSuccess && notes.data.length === 0 && <p className="count">Заметок нет</p>}
      <ul className="notes">
        {notes.data?.map((n) => (
          <li key={n.id}>
            <span>{n.text}</span>
            <button onClick={() => remove.mutate(n.id)} disabled={remove.isPending}>Удалить</button>
          </li>
        ))}
      </ul>
    </>
  );
}
