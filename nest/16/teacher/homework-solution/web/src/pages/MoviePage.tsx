// Страница фильма: средняя оценка, отзывы, форма — для тех, кто вошёл
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../api";
import { useAuth, useMe } from "../auth";

export default function MoviePage() {
  const id = Number(useParams().id);
  const { token } = useAuth();
  const me = useMe();
  const queryClient = useQueryClient();
  const page = useQuery({ queryKey: ["reviews", id], queryFn: () => api.moviePage(id) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["reviews", id] });
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const add = useMutation({ mutationFn: () => api.addReview(id, text, rating), onSuccess: () => { setText(""); refresh(); } });
  const remove = useMutation({ mutationFn: api.removeReview, onSuccess: refresh });
  const navigate = useNavigate();
  const favorite = useMutation({ mutationFn: () => api.addFavorite(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }) });
  // admin удаляет фильм: каталог перезапросить и уйти в него
  // (кэш страницы фильма не трогаем, пока она на экране — иначе React Query сразу запросит её снова)
  const removeMovie = useMutation({
    mutationFn: () => api.removeMovie(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["movies"] });
      navigate("/", { replace: true });
    },
  });

  if (page.isPending) return <p className="loading">Загрузка…</p>;
  if (page.isError) {
    // нет такого фильма — понятная страница вместо текста ошибки
    if (page.error instanceof ApiError && page.error.status === 404)
      return <><h1>Фильм не найден</h1><p><Link to="/">В каталог</Link></p></>;
    return <p className="error">{page.error.message}</p>;
  }
  const { movie, avg, items } = page.data;
  function submit(e: FormEvent) { e.preventDefault(); add.mutate(); }
  return (
    <div className="movie">
      <h1>{movie.title} <small>{movie.year}</small></h1>
      {token && <button onClick={() => favorite.mutate()} disabled={favorite.isPending}>В избранное</button>}{" "}
      {me.data?.role === "admin" && <button onClick={() => removeMovie.mutate()}>Удалить фильм</button>}
      {favorite.isError && <p className="error">{favorite.error.message}</p>}
      <p className="rating">{avg === null ? "Отзывов пока нет" : "★ " + avg.toFixed(1) + " · " + items.length + " отз."}</p>
      <ul className="reviews">
        {items.map((r) => (
          <li key={r.id}>
            <span>{"★".repeat(r.rating)} {r.text} — {r.user.name}</span>
            {(r.userId === me.data?.id || me.data?.role === "admin") && <button onClick={() => remove.mutate(r.id)}>Удалить</button>}
          </li>
        ))}
      </ul>
      {token ? (
        <form onSubmit={submit}>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ваш отзыв" />
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
          </select>
          <button disabled={add.isPending}>Отправить</button>
        </form>
      ) : (
        <p className="hint"><Link to="/login">Войдите</Link>, чтобы написать отзыв</p>
      )}
      {add.isError && <p className="error">{add.error.message}</p>}
    </div>
  );
}
