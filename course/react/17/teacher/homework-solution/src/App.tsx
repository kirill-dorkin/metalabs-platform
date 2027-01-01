// React #17 · Домашнее задание · Проект «Привычки», решение: маршруты и обёртка темы (тема по желанию)
import { Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./features/theme/ThemeContext";
import { HabitPage } from "./pages/HabitPage";
import { HabitsPage } from "./pages/HabitsPage";
import { Layout } from "./pages/Layout";
import { NotFound } from "./pages/NotFound";
import { StatsPage } from "./pages/StatsPage";

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HabitsPage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="habits/:id" element={<HabitPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ThemeProvider>
  );
}
