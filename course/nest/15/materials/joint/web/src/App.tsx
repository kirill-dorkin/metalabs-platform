// Адреса приложения. ШАГ 2: страницу заметок закрыть через RequireAuth
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth";
import LoginPage from "./pages/LoginPage";
import NotesPage from "./pages/NotesPage";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<NotesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
