// React #8 · Хакатон · Самостоятельно · Избранное и отзывы — решение
import { useEffect, useState } from "react";
import { movies } from "./data";

type Review = { id: number; movieId: number; stars: number; text: string };

// читаем сохранённое один раз при старте
function load<T>(key: string, empty: T): T {
  return JSON.parse(localStorage.getItem(key) ?? JSON.stringify(empty));
}

export default function App() {
  const [favorites, setFavorites] = useState<number[]>(() => load("favorites", []));
  const [reviews, setReviews] = useState<Review[]>(() => load("reviews", []));
  const [onlyFav, setOnlyFav] = useState(false);
  const [movieId, setMovieId] = useState(movies[0].id);
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");

  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("reviews", JSON.stringify(reviews));
  }, [reviews]);

  function toggle(id: number) {
    setFavorites(favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id]);
  }

  const visible = onlyFav ? movies.filter((m) => favorites.includes(m.id)) : movies;
  const error = text.trim().length < 5 ? "Минимум 5 символов" : "";
  const titleOf = (id: number) => movies.find((m) => m.id === id)?.title ?? "?";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const id = reviews.length ? Math.max(...reviews.map((r) => r.id)) + 1 : 1;
    setReviews([...reviews, { id, movieId, stars, text }]);
    console.log("Отзыв: " + titleOf(movieId) + " — " + stars + "★");
    setText("");
  }

  function clearAll() {
    setFavorites([]);
    setReviews([]);
    console.log("Очищено");
  }

  return (
    <main>
      <h1>Избранное</h1>
      <p className="count">В избранном: {favorites.length}</p>
      <label className="check">
        <input type="checkbox" checked={onlyFav} onChange={(e) => setOnlyFav(e.target.checked)} /> Только избранное
      </label>
      <ul>
        {visible.map((m) => (
          <li key={m.id}>
            <button className="star" onClick={() => toggle(m.id)}>{favorites.includes(m.id) ? "★" : "☆"}</button>
            <span>{m.title} ({m.year})</span>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit}>
        <select value={movieId} onChange={(e) => setMovieId(Number(e.target.value))}>
          {movies.map((m) => (
            <option key={m.id} value={m.id}>{m.title}</option>
          ))}
        </select>
        <input type="number" min={1} max={5} value={stars} onChange={(e) => setStars(Number(e.target.value))} />
        <textarea value={text} onChange={(e) => setText(e.target.value)} />
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button disabled={error !== ""}>Отправить</button>
          <button type="button" className="secondary" onClick={clearAll}>Очистить всё</button>
        </div>
      </form>
      <ol className="reviews">
        {reviews.map((r) => (
          <li key={r.id}>{titleOf(r.movieId)} — {r.stars}★: {r.text}</li>
        ))}
      </ol>
    </main>
  );
}
