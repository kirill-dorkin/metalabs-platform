// React #18 · Demo Day · Полировка — решение (маршруты)
import { Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./features/theme/ThemeContext";
import { HabitPage } from "./pages/HabitPage";
import { HabitsPage } from "./pages/HabitsPage";
import { Layout } from "./pages/Layout";
import { NotFound } from "./pages/NotFound";
import { StatsPage } from "./pages/StatsPage";
import { ToastProvider } from "./shared/toast";

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HabitsPage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="habits/:id" element={<HabitPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      </ToastProvider>
    </ThemeProvider>
  );
}
