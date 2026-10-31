// ═══ ЭТАП 1 · МАРШРУТЫ
import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import MenuPage from "./pages/MenuPage";
import NotFound from "./pages/NotFound";
import OrdersPage from "./pages/OrdersPage";
// ═══ ЭТАП 3 · СТРАНИЦА ЗАКАЗА
import OrderPage from "./pages/OrderPage";
// ═══ ЭТАП 5 · ВХОД
import RequireAuth from "./auth/RequireAuth";
import LoginPage from "./pages/LoginPage";
// ═══ ЭТАП 6 · СТАТИСТИКА
import StatsPage from "./pages/StatsPage";
// ═══ ЭТАП 1 · МАРШРУТЫ

export default function App() {
  return (
    <Routes>
      {/* ═══ ЭТАП 5 · ВХОД ═══ */}
      <Route path="/login" element={<LoginPage />} />
      {/* ═══ ЭТАП 5 · ВХОД: всё, что внутри, — только после входа ═══ */}
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<OrdersPage />} />
        {/* ═══ ЭТАП 3 · СТРАНИЦА ЗАКАЗА ═══ */}
        <Route path="orders/:id" element={<OrderPage />} />
        <Route path="menu" element={<MenuPage />} />
        {/* ═══ ЭТАП 6 · СТАТИСТИКА ═══ */}
        <Route path="stats" element={<RequireAuth role="admin"><StatsPage /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
