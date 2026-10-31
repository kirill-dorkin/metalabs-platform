// ═══ ЭТАП 1 · МАРШРУТЫ
import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import MenuPage from "./pages/MenuPage";
import NotFound from "./pages/NotFound";
import OrdersPage from "./pages/OrdersPage";
// ═══ ЭТАП 1 · МАРШРУТЫ

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<OrdersPage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
