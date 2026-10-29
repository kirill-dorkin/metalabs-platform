// React #9 · Вместе · Тема и пользователь — решение
import { useState } from "react";
import { ThemeProvider, useTheme } from "./ThemeContext";
import { UserProvider, useUser } from "./UserContext";

function ThemeButton() {
  const { theme, toggle } = useTheme();
  return <button onClick={toggle}>{theme === "light" ? "Тёмная" : "Светлая"}</button>;
}

function Header() {
  const { user, logout } = useUser();
  return (
    <header>
      <span className="logo">☕ Кофейня</span>
      <span className="user">{user ?? "Гость"}</span>
      {user && <button className="secondary" onClick={logout}>Выйти</button>}
      <ThemeButton />
    </header>
  );
}

function LoginForm() {
  const { user, login } = useUser();
  const [name, setName] = useState("");
  if (user) return null;
  return (
    <div className="row">
      <input placeholder="Имя" value={name} onChange={(e) => setName(e.target.value)} />
      <button onClick={() => { login(name); setName(""); }}>Войти</button>
    </div>
  );
}

function MenuCard() {
  const { theme } = useTheme();
  const { user } = useUser();
  return (
    <div className={"card " + theme}>
      Меню дня: латте
      {user && <p className="hello">{user}, ваш латте −10%</p>}
    </div>
  );
}

function Layout() {
  return (
    <main>
      <Header />
      <LoginForm />
      <MenuCard />
    </main>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <UserProvider>
        <Layout />
      </UserProvider>
    </ThemeProvider>
  );
}
