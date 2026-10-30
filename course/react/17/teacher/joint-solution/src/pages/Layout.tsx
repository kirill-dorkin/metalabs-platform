// Каркас: шапка и место для страниц
import { NavLink, Outlet } from "react-router-dom";
import { ErrorBoundary } from "../shared/ErrorBoundary";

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
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </main>
  );
}
