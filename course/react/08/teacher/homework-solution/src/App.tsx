// React #8 · Хакатон · Домашнее задание · сайт «Кинотека», решение
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { GENRES, type Genre, type Movie, type Status } from "./types";

type LayoutProps = { status: Status; favCount: number };

function Layout({ status, favCount }: LayoutProps) {
  return (
    <main>
      <header>
        <span className="logo">🎬 Кинотека</span>
        <nav>
          <NavLink to="/" end>Фильмы</NavLink>
          <NavLink to="/favorites">Избранное ({favCount})</NavLink>
          <NavLink to="/add">+ Фильм</NavLink>
          <NavLink to="/about">О проекте</NavLink>
        </nav>
      </header>
      {status === "loading" && <p className="status">Загрузка…</p>}
      {status === "error" && <p className="error">Не удалось загрузить фильмы</p>}
      {status === "ok" && <Outlet />}
    </main>
  );
}

function MovieList({ movies }: { movies: Movie[] }) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const genre = params.get("genre");

  const visible = movies
    .filter((m) => !genre || m.genre === genre)
    .filter((m) => m.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <h1>Фильмы</h1>
      <div className="row">
        <button className={!genre ? "active" : ""} onClick={() => setParams({})}>Все</button>
        {GENRES.map(([value, label]) => (
          <button key={value} className={genre === value ? "active" : ""} onClick={() => setParams({ genre: value })}>
            {label}
          </button>
        ))}
      </div>
      <input placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul>
        {visible.map((m) => (
          <li key={m.id}>
            <Link to={"/movie/" + m.id}>{m.title} ({m.year})</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

type MoviePageProps = { movies: Movie[]; favorites: number[]; onToggle: (id: number) => void };

function MoviePage({ movies, favorites, onToggle }: MoviePageProps) {
  const { id } = useParams();
  const movie = movies.find((m) => m.id === Number(id));

  useEffect(() => {
    if (movie) document.title = movie.title;
  }, [movie]);

  if (!movie) return <p className="muted">Фильм не найден</p>;
  const isFav = favorites.includes(movie.id);

  return (
    <>
      <h2>{movie.title}</h2>
      <p className="rating">★ {movie.rating}</p>
      <p>{movie.about}</p>
      <div className="row">
        <button onClick={() => onToggle(movie.id)}>{isFav ? "★ В избранном" : "☆ В избранное"}</button>
        <Link to="/">← Все фильмы</Link>
      </div>
    </>
  );
}

function Favorites({ movies, favorites }: { movies: Movie[]; favorites: number[] }) {
  const list = movies.filter((m) => favorites.includes(m.id));
  return (
    <>
      <h1>Избранное</h1>
      {list.length === 0 ? (
        <p className="empty">Пока пусто</p>
      ) : (
        <ul>
          {list.map((m) => (
            <li key={m.id}>
              <Link to={"/movie/" + m.id}>{m.title} ({m.year})</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type NewMovie = { title: string; year: number; genre: Genre; rating: number };
type FormState = { title: string; year: string; genre: Genre; rating: string };
const emptyForm: FormState = { title: "", year: "", genre: "drama", rating: "" };

function AddMovie({ onAdd }: { onAdd: (m: NewMovie) => void }) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitted, setSubmitted] = useState(false);

  const year = Number(form.year);
  const rating = Number(form.rating);
  const titleError = form.title.trim().length < 2 ? "Минимум 2 символа" : "";
  const yearError = form.year === "" || year < 1900 || year > 2030 ? "Год 1900–2030" : "";
  const ratingError = form.rating === "" || rating < 1 || rating > 10 ? "Рейтинг 1–10" : "";
  const errors = [titleError, yearError, ratingError].filter((e) => e !== "");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (errors.length > 0) {
      console.log("Есть ошибки: " + errors.length);
      return;
    }
    onAdd({ title: form.title.trim(), year, genre: form.genre, rating });
  }

  const show = (msg: string) => submitted && msg && <p className="error">{msg}</p>;

  return (
    <>
      <h1>Новый фильм</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Название
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        {show(titleError)}
        <label>
          Год
          <input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
        </label>
        {show(yearError)}
        <label>
          Жанр
          <select value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value as Genre })}>
            {GENRES.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          Рейтинг
          <input type="number" step={0.1} value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} />
        </label>
        {show(ratingError)}
        <button>Добавить</button>
      </form>
    </>
  );
}

export default function App() {
  const [status, setStatus] = useState<Status>("loading");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [favorites, setFavorites] = useState<number[]>(() => JSON.parse(localStorage.getItem("favorites") ?? "[]"));
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/movies.json")
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((data: Movie[]) => {
        setMovies(data);
        setStatus("ok");
        console.log("Фильмов: " + data.length);
      })
      .catch(() => setStatus("error"));
  }, []);

  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  function toggleFavorite(id: number) {
    const next = favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id];
    setFavorites(next);
    console.log("Избранное: " + next.length);
  }

  function addMovie(m: NewMovie) {
    const id = Math.max(0, ...movies.map((x) => x.id)) + 1;
    setMovies([...movies, { id, ...m, about: "Добавлен вручную" }]);
    console.log("Добавлен: " + m.title);
    navigate("/movie/" + id);
  }

  return (
    <Routes>
      <Route path="/" element={<Layout status={status} favCount={favorites.length} />}>
        <Route index element={<MovieList movies={movies} />} />
        <Route path="movie/:id" element={<MoviePage movies={movies} favorites={favorites} onToggle={toggleFavorite} />} />
        <Route path="favorites" element={<Favorites movies={movies} favorites={favorites} />} />
        <Route path="add" element={<AddMovie onAdd={addMovie} />} />
        <Route path="about" element={<h1>О проекте</h1>} />
        <Route path="*" element={<h2>Страница не найдена</h2>} />
      </Route>
    </Routes>
  );
}

// ── БОНУС · СНАЧАЛА ЛУЧШИЕ ──
// 1) Сортировка. В MovieList меняем КОПИЮ параметров, тогда второй параметр не пропадёт:
//   const byRating = params.get("sort") === "rating";
//   function setParam(key: string, value: string | null) {
//     const next = new URLSearchParams(params);
//     if (value) next.set(key, value);
//     else next.delete(key);
//     setParams(next);
//   }
//   const sorted = byRating ? [...visible].sort((a, b) => b.rating - a.rating) : visible;
// Кнопки: «Все» setParam("genre", null), жанр setParam("genre", value),
//   <button className={byRating ? "active" : ""} onClick={() => setParam("sort", byRating ? null : "rating")}>По рейтингу</button>
// В списке вместо visible стоит sorted.
// 2) О проекте. В маршруте about:
//   element={<><h1>О проекте</h1><p>Фильмов: {movies.length} · в избранном: {favorites.length}</p></>}
