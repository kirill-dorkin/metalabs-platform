// БОНУС · Сводка для admin. Остальным «Нет доступа» (а защита на сервере: он ответит 403)
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useMe } from "../auth";

export default function StatsPage() {
  const me = useMe();
  const admin = me.data?.role === "admin";
  const stats = useQuery({ queryKey: ["stats"], queryFn: api.stats, enabled: admin });
  if (!admin) return <p className="forbidden">Нет доступа</p>;
  const s = stats.data;
  return (
    <>
      <h1>Сводка</h1>
      {stats.isPending && <p className="loading">Загрузка…</p>}
      {stats.isError && <p className="error">{stats.error.message}</p>}
      {s && <p className="stats">Фильмов: {s.movies} · Отзывов: {s.reviews} · Пользователей: {s.users} · Лучший: {s.top ? s.top.title + " (" + s.top.avg + ")" : "нет"}</p>}
    </>
  );
}
