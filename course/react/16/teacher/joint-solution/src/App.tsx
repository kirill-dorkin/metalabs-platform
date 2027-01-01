// React #16 · Практика урока · Список покупок с сервером — решение
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { addItem, deleteItem, getItems, toggleItem, type Item } from "./server";

export default function App() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const items = useQuery({ queryKey: ["items"], queryFn: getItems });

  const add = useMutation({
    mutationFn: addItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
  });

  const toggle = useMutation({
    mutationFn: toggleItem,
    onSuccess: (updated) =>
      queryClient.setQueryData<Item[]>(["items"], (old) => old?.map((i) => (i.id === updated.id ? updated : i))),
  });

  const remove = useMutation({
    mutationFn: deleteItem,
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: ["items"] });
      const prev = queryClient.getQueryData<Item[]>(["items"]);
      queryClient.setQueryData<Item[]>(["items"], (old) => old?.filter((i) => i.id !== id));
      return { prev };
    },
    onError: (_e, _id, ctx) => queryClient.setQueryData(["items"], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    add.mutate(title, { onSuccess: () => setTitle("") });
  }

  return (
    <main>
      <h1>Покупки</h1>
      <form className="row" onSubmit={submit}>
        <input placeholder="Что купить" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button disabled={add.isPending}>Добавить</button>
        {add.isPending && <span className="saving">Сохраняем…</span>}
      </form>
      {add.isError && <p className="error">{add.error.message}</p>}
      {items.isPending && <p className="status">Загрузка…</p>}
      <ul className="items">
        {items.data?.map((i) => (
          <li key={i.id} className={i.bought ? "bought" : ""}>
            <span>{i.title}</span>
            <div className="row">
              <button className="secondary" onClick={() => toggle.mutate(i.id)}>✓</button>
              <button className="secondary" onClick={() => remove.mutate(i.id)}>✕</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
