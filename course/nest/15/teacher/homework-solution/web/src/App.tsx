// Адреса: /login открыт всем, страницы внутри Layout после входа, /admin только для роли admin
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, RequireAuth, RequireRole } from "./auth";
import AdminPage from "./pages/AdminPage";
import Layout from "./pages/Layout";
import LoginPage from "./pages/LoginPage";
import NotesPage from "./pages/NotesPage";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth><Layout /></RequireAuth>}>
          <Route index element={<NotesPage />} />
          <Route path="admin" element={<RequireRole role="admin"><AdminPage /></RequireRole>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
