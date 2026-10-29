// React #8 · Хакатон · Старт вместе · Каркас «Кинотека» — решение
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, Route, Routes, useParams, useSearchParams } from "react-router-dom";
import { GENRES, type Movie, type Status } from "./types";

function Layout({ status }: { status: Status }) {
  return (
    <main>
      <header>
        <span className="logo">🎬 Кинотека</span>
        <nav>
          <NavLink to="/" end>Фильмы</NavLink>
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

function MoviePage({ movies }: { movies: Movie[] }) {
  const { id } = useParams();
  const movie = movies.find((m) => m.id === Number(id));

  useEffect(() => {
    if (movie) document.title = movie.title;
  }, [movie]);

  if (!movie) return <p className="muted">Фильм не найден</p>;

  return (
    <>
      <h2>{movie.title}</h2>
      <p className="rating">★ {movie.rating}</p>
      <p>{movie.about}</p>
      <Link to="/">← Все фильмы</Link>
    </>
  );
}

export default function App() {
  const [status, setStatus] = useState<Status>("loading");
  const [movies, setMovies] = useState<Movie[]>([]);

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

  return (
    <Routes>
      <Route path="/" element={<Layout status={status} />}>
        <Route index element={<MovieList movies={movies} />} />
        <Route path="movie/:id" element={<MoviePage movies={movies} />} />
        <Route path="about" element={<h1>О проекте</h1>} />
        <Route path="*" element={<h2>Страница не найдена</h2>} />
      </Route>
    </Routes>
  );
}
