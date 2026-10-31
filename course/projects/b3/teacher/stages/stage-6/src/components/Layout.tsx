// Каркас кабинета: боковая панель + текущая страница (Outlet)
import { NavLink, Outlet } from "react-router-dom";
// ═══ ЭТАП 2 · СЧЁТЧИК НОВЫХ
import { useOrders } from "../hooks";
// ═══ ЭТАП 5 · ВХОД
import { useAuth } from "../auth/AuthContext";

export default function Layout() {
  // ═══ ЭТАП 2 · СЧЁТЧИК НОВЫХ: тот же запрос, что на доске, — из кэша, без лишнего похода на сервер
  const orders = useOrders();
  const fresh = orders.data?.filter((o) => o.status === "new").length ?? 0;
  // ═══ ЭТАП 5 · ВХОД
  const { user, logout } = useAuth();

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
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
