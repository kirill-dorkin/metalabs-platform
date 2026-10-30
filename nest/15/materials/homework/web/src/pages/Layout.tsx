// Общая рамка для страниц после входа: шапка, меню, а внутри — текущая страница (Outlet)
import { NavLink, Outlet } from "react-router-dom";
import { useAuth, useMe } from "../auth";

export default function Layout() {
  const { logout } = useAuth();
  const me = useMe();
  return (
    <main>
      <header>
        <span className="user">{me.data?.name} · {me.data?.role}</span>
        <button onClick={() => logout()}>Выйти</button>
      </header>
      <nav>
        <NavLink to="/" end>Заметки</NavLink>
        <NavLink to="/admin">Админка</NavLink>
      </nav>
      <Outlet />
    </main>
  );
}
