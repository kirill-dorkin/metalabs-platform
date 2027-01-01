// Общая рамка для страниц после входа: шапка, меню, а внутри текущая страница (Outlet)
import { useQueryClient } from "@tanstack/react-query";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth, useMe } from "../auth";

export default function Layout() {
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const me = useMe();
  return (
    <main>
      <header>
        <span className="user">{me.data?.name} · {me.data?.role}</span>
        {/* все данные страницы ещё раз, несколько запросов сразу */}
        <button onClick={() => queryClient.invalidateQueries()}>Обновить</button>
        <button onClick={() => logout()}>Выйти</button>
      </header>
      <nav>
        <NavLink to="/" end>Заметки</NavLink>
        {me.data?.role === "admin" && <NavLink to="/admin">Админка</NavLink>}
      </nav>
      <Outlet />
    </main>
  );
}
