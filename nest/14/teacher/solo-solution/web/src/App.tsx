import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "./api";

export default function App() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  // q в ключе: другой поиск — другой запрос и своя запись в кэше
  const books = useQuery({ queryKey: ["books", q], queryFn: () => api.books(q) });

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(5);
  // ["books"] — сбросит ВСЕ списки: и с поиском, и без
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["books"] });
  const add = useMutation({ mutationFn: api.addBook, onSuccess: () => { setTitle(""); setAuthor(""); refresh(); } });
  const remove = useMutation({ mutationFn: api.removeBook, onSuccess: refresh });

  function find(e: FormEvent) { e.preventDefault(); setQ(search.trim()); }
  function submit(e: FormEvent) { e.preventDefault(); add.mutate({ title, author, rating }); }

  const list = books.data ?? [];
  return (
    <main>
      <h1>Книжная полка</h1>
      <form onSubmit={find}>
        <input type="text" className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Название или автор" />
        <button>Найти</button>
      </form>
      {books.isPending && <p className="loading">Загрузка…</p>}
      {books.isError && <p className="error">Сервер недоступен: {books.error.message}</p>}
      <ul className="books">
        {list.map((b) => (
          <li key={b.id}>
            <span>{b.title} — {b.author} · {"★".repeat(b.rating)}</span>
            <button onClick={() => remove.mutate(b.id)}>Убрать</button>
          </li>
        ))}
      </ul>
      <p className="count">Книг: {list.length}</p>
      <form onSubmit={submit}>
        <input type="text" name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название" />
        <input type="text" name="author" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Автор" />
        <select name="rating" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
        </select>
        <button disabled={add.isPending}>Добавить</button>
      </form>
      {add.isError && <p className="error">{add.error.message}</p>}
    </main>
  );
}
