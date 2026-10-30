// Моё избранное — только после входа (RequireAuth в App)
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api";

export default function FavoritesPage() {
  const favorites = useQuery({ queryKey: ["favorites"], queryFn: api.favorites });
  return (
    <>
      <h1>Избранное</h1>
      {favorites.isSuccess && favorites.data.length === 0 && <p className="count">Пока пусто</p>}
      <ul className="favorites">{favorites.data?.map((m) => <li key={m.id}><Link to={"/movies/" + m.id}>{m.title}</Link><b>{m.year}</b></li>)}</ul>
    </>
  );
}
