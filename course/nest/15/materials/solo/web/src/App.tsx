// Адреса приложения. ШАГ 1: <Routes>, адреса /login, /register и /, по ТЗ в TASK.ts
import { AuthProvider } from "./auth";
import LoginPage from "./pages/LoginPage";

export default function App() {
  return (
    <AuthProvider>
      <LoginPage />
    </AuthProvider>
  );
}
