// Кинотека. ШАГ 3: шапка (Header) на всех страницах — по ТЗ в TASK.ts
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth";
import CatalogPage from "./pages/CatalogPage";
import LoginPage from "./pages/LoginPage";

export default function App() {
  return (
    <AuthProvider>
      <main>
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </AuthProvider>
  );
}
