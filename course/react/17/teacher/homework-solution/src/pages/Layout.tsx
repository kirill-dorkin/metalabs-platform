// Каркас: шапка со счётчиком «сегодня» (кнопка темы по желанию)
import { NavLink, Outlet } from "react-router-dom";
import { useHabits } from "../features/habits/api";
import { useTheme } from "../features/theme/ThemeContext";
import { ErrorBoundary } from "../shared/ErrorBoundary";

export function Layout() {
  const today = useHabits((list) => list.filter((h) => h.doneToday).length);
  const { theme, toggle } = useTheme();

  return (
    <main>
      <header>
        <span className="logo">✅ Привычки</span>
        <span className="today">Сегодня: {today.data ?? 0}</span>
        <nav>
          <NavLink to="/" end>Привычки</NavLink>
          <NavLink to="/stats">Статистика</NavLink>
        </nav>
        <button className="secondary" onClick={toggle}>{theme === "light" ? "🌙" : "☀️"}</button>
      </header>
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </main>
  );
}
