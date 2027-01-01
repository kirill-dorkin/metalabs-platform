// Моё избранное, только после входа (RequireAuth в App)
import { Link } from "react-router-dom";
import { useFavorites } from "../favorites";

export default function FavoritesPage() {
  const favorites = useFavorites();
  return (
    <>
      <h1>Избранное</h1>
      {favorites.isPending && <p className="loading">Загрузка…</p>}
      {favorites.isError && <p className="error">{favorites.error.message}</p>}
      {favorites.isSuccess && favorites.data.length === 0 && <p className="count">Пока пусто</p>}
      <ul className="favorites">{favorites.data?.map((m) => <li key={m.id}><Link to={"/movies/" + m.id}>{m.title}</Link><b>{m.year}</b></li>)}</ul>
    </>
  );
}
