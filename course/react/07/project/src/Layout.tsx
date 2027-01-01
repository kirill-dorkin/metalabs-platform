import { NavLink, Outlet, useLocation } from "react-router-dom";
import Mountains from "./Mountains";

export default function Layout() {
  const { pathname, search } = useLocation();

  return (
    <main>
      <Mountains />
      <span className="logo">Тоо Жели</span>
      // ▸ 1
      <nav>
        <NavLink to="/">Группа</NavLink>
        <NavLink to="/tour">Концерты</NavLink>
      </nav>
      <Outlet />
      // ◂
      <footer>Вы здесь: <b>{pathname + search}</b></footer>
    </main>
  );
}
