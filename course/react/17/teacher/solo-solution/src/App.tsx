// React #17 · Дополнительное задание · «Управление привычкой», решение: маршруты не меняются
import { Route, Routes } from "react-router-dom";
import { HabitPage } from "./pages/HabitPage";
import { HabitsPage } from "./pages/HabitsPage";
import { Layout } from "./pages/Layout";
import { NotFound } from "./pages/NotFound";
import { StatsPage } from "./pages/StatsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HabitsPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="habits/:id" element={<HabitPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
