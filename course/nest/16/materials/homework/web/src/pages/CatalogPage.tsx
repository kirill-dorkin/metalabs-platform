// Каталог — публичный: виден без входа. Форма добавления — только для admin
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useMe } from "../auth";
import type { Genre } from "../types";

const GENRES: Genre[] = ["drama", "comedy", "cartoon", "scifi"];

export default function CatalogPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  // каталог меняется редко — 30 с не перезапрашиваем при каждом переходе
  const movies = useQuery({ queryKey: ["movies"], queryFn: api.movies, staleTime: 30_000 });
  const [title, setTitle] = useState("");
  const [year, setYear] = useState("");
  const [genre, setGenre] = useState<Genre>("drama");
  const add = useMutation({
    mutationFn: () => api.addMovie({ title, year: Number(year), genre }),
    onSuccess: () => { setTitle(""); setYear(""); queryClient.invalidateQueries({ queryKey: ["movies"] }); },
  });

  function submit(e: FormEvent) { e.preventDefault(); add.mutate(); }
  return (
    <>
      <h1>Кинотека</h1>
      {movies.isPending && <p className="loading">Загрузка…</p>}
      {movies.isError && <p className="error">Сервер недоступен: {movies.error.message}</p>}
      <ul className="movies">{movies.data?.map((m) => <li key={m.id}><Link to={"/movies/" + m.id}>{m.title}</Link><b>{m.year}</b></li>)}</ul>
      {me.data?.role === "admin" && (
        <>
          <form className="add" onSubmit={submit}>
            <input type="text" name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название" />
            <input type="text" name="year" value={year} onChange={(e) => setYear(e.target.value)} placeholder="Год" />
            <select name="genre" value={genre} onChange={(e) => setGenre(e.target.value as Genre)}>
              {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <button disabled={add.isPending}>Добавить</button>
          </form>
          {add.isError && <p className="error">{add.error.message}</p>}
        </>
      )}
    </>
  );
}
