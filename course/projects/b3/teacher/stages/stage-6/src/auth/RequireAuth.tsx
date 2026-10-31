// Охрана страниц: не вошёл — на /login (и запомним, куда шёл).
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
// ═══ ЭТАП 6 · СТАТИСТИКА
import type { Role } from "../api";
import { useAuth } from "./AuthContext";

// ═══ ЭТАП 6 · СТАТИСТИКА: role — страница только для этой роли
export default function RequireAuth({ children, role }: { children: ReactNode; role?: Role }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // ═══ ЭТАП 6 · СТАТИСТИКА
  // Это только удобство интерфейса. Настоящая защита — на сервере: API ответит 403 (блок 4).
  if (role && user.role !== role) return <p className="error">Эта страница — только для администратора.</p>;
  return children;
}
