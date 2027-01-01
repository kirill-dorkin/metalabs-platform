// React #15 · Самостоятельно · Пользователи на React Query — решение
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { fetchUser, fetchUsers } from "./api";

export default function App() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const users = useQuery({ queryKey: ["users"], queryFn: fetchUsers, staleTime: 60_000 });
  const details = useQuery({
    queryKey: ["user", selectedId],
    queryFn: () => fetchUser(selectedId!),
    enabled: selectedId !== null,
    staleTime: 60_000,
  });

  const visible = (users.data ?? []).filter((u) => u.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <main>
      <h1>Пользователи</h1>
      <input placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
      {users.isPending && <p className="status">Загрузка…</p>}
      <ul className="users">
        {visible.map((u) => (
          <li key={u.id}>
            <button className="secondary" onClick={() => setSelectedId(u.id)}>{u.name}</button>
          </li>
        ))}
      </ul>
      <div className="details">
        {selectedId === null && "Выберите пользователя"}
        {selectedId !== null && details.isPending && "Загрузка…"}
        {details.isError && details.error.message}
        {details.data && details.data.email + " · " + details.data.city}
      </div>
      <p className="cache">В кэше: {queryClient.getQueryCache().getAll().length}</p>
    </main>
  );
}
