import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "./api";

export default function App() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const products = useQuery({
    queryKey: ["products", page, q],
    queryFn: () => api.products(page, q),
    placeholderData: keepPreviousData, // пока грузится новая страница, видна старая
  });

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });
  const add = useMutation({ mutationFn: api.addProduct, onSuccess: () => { setName(""); setPrice(""); refresh(); } });
  const remove = useMutation({ mutationFn: api.removeProduct, onSuccess: refresh });

  const data = products.data;
  // удалили последний товар на странице: шагаем назад. Номер из ответа: пока грузится новая страница, data ещё прежняя
  useEffect(() => {
    if (data && data.items.length === 0 && data.page > 1) setPage(data.page - 1);
  }, [data]);

  function find(e: FormEvent) { e.preventDefault(); setQ(search.trim()); setPage(1); }
  function submit(e: FormEvent) { e.preventDefault(); add.mutate({ name, price: Number(price) }); }

  const errors = add.error instanceof ApiError ? add.error.messages : add.error ? [add.error.message] : [];
  return (
    <main>
      <h1>Каталог</h1>
      {data && <p className="total">Товаров: {data.total}</p>}
      <form onSubmit={find}>
        <input type="text" className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по названию" />
        <button>Найти</button>
      </form>
      {products.isPending && <p className="loading">Загрузка…</p>}
      {products.isError && <p className="error">Сервер недоступен: {products.error.message}</p>}
      <ul className="products">
        {data?.items.map((p) => (
          <li key={p.id}>
            <span>{p.name}, {p.price.toLocaleString("ru-RU")} сом</span>
            <button onClick={() => remove.mutate(p.id)}>Удалить</button>
          </li>
        ))}
      </ul>
      {data && (
        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Назад</button>
          <span className="page">Стр. {data.page} из {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Вперёд</button>
        </div>
      )}
      <form onSubmit={submit}>
        <input type="text" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Название" />
        <input type="text" name="price" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Цена" />
        <button disabled={add.isPending}>Добавить</button>
      </form>
      {errors.length > 0 && <ul className="errors">{errors.map((m) => <li key={m}>{m}</li>)}</ul>}
    </main>
  );
}
