// Адреса приложения. ШАГ 1: <Routes> — /login, /register, / (RequireAuth) — по ТЗ в TASK.ts
import { AuthProvider } from "./auth";
import LoginPage from "./pages/LoginPage";

export default function App() {
  return (
    <AuthProvider>
      <LoginPage />
    </AuthProvider>
  );
}
