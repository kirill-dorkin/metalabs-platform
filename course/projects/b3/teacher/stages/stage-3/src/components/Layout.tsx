// Каркас кабинета: боковая панель + текущая страница (Outlet)
import { NavLink, Outlet } from "react-router-dom";
// ═══ ЭТАП 2 · СЧЁТЧИК НОВЫХ
import { useOrders } from "../hooks";

export default function Layout() {
  // ═══ ЭТАП 2 · СЧЁТЧИК НОВЫХ: тот же запрос, что на доске, — из кэша, без лишнего похода на сервер
  const orders = useOrders();
  const fresh = orders.data?.filter((o) => o.status === "new").length ?? 0;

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
        </nav>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
