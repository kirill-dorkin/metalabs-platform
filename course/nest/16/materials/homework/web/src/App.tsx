// Кинотека: шапка на всех страницах, каталог открыт всем, вход на /login
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth, useMe } from "./auth";
import CatalogPage from "./pages/CatalogPage";
import LoginPage from "./pages/LoginPage";
import MoviePage from "./pages/MoviePage";

function Header() {
  const { token, logout } = useAuth();
  const me = useMe();
  return (
    <header>
      <Link to="/">Кинотека</Link>
      {token ? (
        <span>
          <span className="user">{me.data?.name}</span> <button onClick={() => logout()}>Выйти</button>
        </span>
      ) : (
        <Link to="/login">Войти</Link>
      )}
    </header>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <main>
        <Header />
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/movies/:id" element={<MoviePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </AuthProvider>
  );
}
