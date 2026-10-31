// ═══ ЭТАП 1 · МАРШРУТЫ
import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import MenuPage from "./pages/MenuPage";
import NotFound from "./pages/NotFound";
import OrdersPage from "./pages/OrdersPage";
// ═══ ЭТАП 3 · СТРАНИЦА ЗАКАЗА
import OrderPage from "./pages/OrderPage";
// ═══ ЭТАП 1 · МАРШРУТЫ

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<OrdersPage />} />
        {/* ═══ ЭТАП 3 · СТРАНИЦА ЗАКАЗА ═══ */}
        <Route path="orders/:id" element={<OrderPage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
