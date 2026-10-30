// Кинотека: шапка на всех страницах, каталог — публичный, вход — /login
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, RequireAuth, useAuth, useMe } from "./auth";
import CatalogPage from "./pages/CatalogPage";
import FavoritesPage from "./pages/FavoritesPage";
import LoginPage from "./pages/LoginPage";
import MoviePage from "./pages/MoviePage";
import StatsPage from "./pages/StatsPage";

function Header() {
  const { token, logout } = useAuth();
  const me = useMe();
  return (
    <header>
      <Link to="/">Кинотека</Link>
      {token ? (
        <span>
          <Link to="/favorites">Избранное</Link>{" "}
          {me.data?.role === "admin" && <><Link to="/stats">Сводка</Link>{" "}</>}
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
          <Route path="/favorites" element={<RequireAuth><FavoritesPage /></RequireAuth>} />
          <Route path="/stats" element={<RequireAuth><StatsPage /></RequireAuth>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </AuthProvider>
  );
}
