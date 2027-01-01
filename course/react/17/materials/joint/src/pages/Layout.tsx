// Каркас: шапка и место для страниц (React #7). Готово, изменится только в шаге 8
import { NavLink, Outlet } from "react-router-dom";

export function Layout() {
  return (
    <main>
      <header>
        <span className="logo">✅ Привычки</span>
        <nav>
          <NavLink to="/" end>Привычки</NavLink>
          <NavLink to="/stats">Статистика</NavLink>
        </nav>
      </header>
      <Outlet />
    </main>
  );
}
