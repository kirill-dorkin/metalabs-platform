// ═══ ДО 1
// Сюда на этапе 1 придут маршруты. Пока — заглушка, чтобы проект запускался.
export default function App() {
  return (
    <main className="main">
      <h1 className="page-title">Кабинет Zerno</h1>
      <p className="muted">Начинаем с этапа 1 в MARATHON.md</p>
    </main>
  );
}
// ═══ /ДО 1
// ═══ ЭТАП 1 · МАРШРУТЫ
import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import MenuPage from "./pages/MenuPage";
import NotFound from "./pages/NotFound";
import OrdersPage from "./pages/OrdersPage";
// ═══ /1
// ═══ ЭТАП 3 · СТРАНИЦА ЗАКАЗА
import OrderPage from "./pages/OrderPage";
// ═══ /3
// ═══ ЭТАП 5 · ВХОД
import RequireAuth from "./auth/RequireAuth";
import LoginPage from "./pages/LoginPage";
// ═══ /5
// ═══ ЭТАП 6 · СТАТИСТИКА
import StatsPage from "./pages/StatsPage";
// ═══ /6
// ═══ ЭТАП 1 · МАРШРУТЫ

export default function App() {
  return (
    <Routes>
      {/* ═══ ЭТАП 5 · ВХОД ═══ */}
      <Route path="/login" element={<LoginPage />} />
      {/* ═══ /5 ═══ */}
      {/* ═══ ДО 5 ═══ */}
      <Route element={<Layout />}>
      {/* ═══ /ДО 5 ═══ */}
      {/* ═══ ЭТАП 5 · ВХОД: всё, что внутри, — только после входа ═══ */}
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
      {/* ═══ /5 ═══ */}
        <Route index element={<OrdersPage />} />
        {/* ═══ ЭТАП 3 · СТРАНИЦА ЗАКАЗА ═══ */}
        <Route path="orders/:id" element={<OrderPage />} />
        {/* ═══ /3 ═══ */}
        <Route path="menu" element={<MenuPage />} />
        {/* ═══ ЭТАП 6 · СТАТИСТИКА ═══ */}
        <Route path="stats" element={<RequireAuth role="admin"><StatsPage /></RequireAuth>} />
        {/* ═══ /6 ═══ */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
// ═══ /1
