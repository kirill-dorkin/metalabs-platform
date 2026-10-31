// Каркас кабинета: боковая панель + текущая страница (Outlet)
import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {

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
