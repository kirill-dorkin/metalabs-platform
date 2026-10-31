// Каркас кабинета: боковая панель + текущая страница (Outlet)
import { NavLink, Outlet } from "react-router-dom";
// ═══ ЭТАП 2 · СЧЁТЧИК НОВЫХ
import { useOrders } from "../hooks";
// ═══ /2
// ═══ ЭТАП 5 · ВХОД
import { useAuth } from "../auth/AuthContext";
// ═══ /5

export default function Layout() {
  // ═══ ЭТАП 2 · СЧЁТЧИК НОВЫХ: тот же запрос, что на доске, — из кэша, без лишнего похода на сервер
  const orders = useOrders();
  const fresh = orders.data?.filter((o) => o.status === "new").length ?? 0;
  // ═══ /2
  // ═══ ЭТАП 5 · ВХОД
  const { user, logout } = useAuth();
  // ═══ /5

  return (
    <div className="app">
      <aside className="sidebar">
        <NavLink className="sidebar__logo" to="/">
          <img src="/img/logo.svg" alt="" />
          <span>
            Zerno
            <small>кабинет бариста</small>
          </span>
        </NavLink>
        <nav className="sidebar__nav">
          <NavLink className="sidebar__link" to="/" end>
            Заказы
            {/* ═══ ЭТАП 2 · СЧЁТЧИК НОВЫХ ═══ */}
            {fresh > 0 && <span className="sidebar__count">{fresh}</span>}
            {/* ═══ /2 ═══ */}
          </NavLink>
          <NavLink className="sidebar__link" to="/menu">
            Меню и стоп-лист
          </NavLink>
          {/* ═══ ЭТАП 6 · СТАТИСТИКА: ссылку видит только администратор ═══ */}
          {user?.role === "admin" && (
            <NavLink className="sidebar__link" to="/stats">
              Статистика
            </NavLink>
          )}
          {/* ═══ /6 ═══ */}
        </nav>
        {/* ═══ ЭТАП 5 · ВХОД ═══ */}
        {user && (
          <div className="sidebar__user">
            <span>
              <b>{user.name}</b>
              {user.role === "admin" ? "администратор" : "бариста"}
            </span>
            <button className="button button--ghost button--small" onClick={logout}>
              Выйти
            </button>
          </div>
        )}
        {/* ═══ /5 ═══ */}
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
