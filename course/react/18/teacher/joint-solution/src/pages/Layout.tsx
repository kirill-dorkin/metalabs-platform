// Каркас: шапка со счётчиком «сегодня» и темой
import { useQueryClient } from "@tanstack/react-query";
import { NavLink, Outlet } from "react-router-dom";
import { habitKeys, useHabits } from "../features/habits/api";
import { useTheme } from "../features/theme/ThemeContext";
import { ErrorBoundary } from "../shared/ErrorBoundary";
import { useToast } from "../shared/toast";

export function Layout() {
  const today = useHabits((list) => list.filter((h) => h.doneToday).length);
  const { theme, toggle } = useTheme();
  const queryClient = useQueryClient();
  const { show } = useToast();

  function demoData() {
    localStorage.removeItem("server-habits");
    queryClient.invalidateQueries({ queryKey: habitKeys.all });
    show("Демо-данные загружены");
  }

  return (
    <main>
      <header>
        <span className="logo">✅ Привычки</span>
        <span className="today">Сегодня: {today.data ?? 0}</span>
        <nav>
          <NavLink to="/" end>Привычки</NavLink>
          <NavLink to="/stats">Статистика</NavLink>
        </nav>
        <button className="secondary" aria-label="Сменить тему" onClick={toggle}>{theme === "light" ? "🌙" : "☀️"}</button>
      </header>
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
      <footer>
        <button className="secondary" onClick={demoData}>Демо-данные</button>
      </footer>
    </main>
  );
}
