// React #7 · Вместе · Сайт кофейни — решение
import { useEffect } from "react";
import { Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { drinks } from "./data";

function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    console.log("Адрес: " + pathname);
  }, [pathname]);

  return (
    <main>
      <header>
        <span className="logo">☕</span>
        <nav>
          <NavLink to="/" end>Главная</NavLink>
          <NavLink to="/menu">Меню</NavLink>
        </nav>
      </header>
      <Outlet />
    </main>
  );
}

function Home() {
  return <h1>Кофейня</h1>;
}

function Menu() {
  return (
    <>
      <h1>Меню</h1>
      <ul>
        {drinks.map((d) => (
          <li key={d.id}>
            <Link to={"/menu/" + d.id}>{d.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function DrinkPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const drink = drinks.find((d) => d.id === Number(id));

  if (!drink) return <p className="muted">Нет такого напитка</p>;

  // стрелка создаётся ПОСЛЕ проверки — TypeScript знает, что drink есть
  const order = () => {
    console.log("Заказ: " + drink.title);
    navigate("/thanks");
  };

  return (
    <>
      <h2>{drink.title}</h2>
      <p className="price">{drink.price} сом</p>
      <p>{drink.about}</p>
      <div className="row">
        <button className="secondary" onClick={() => navigate("/menu")}>← К меню</button>
        <button onClick={order}>Заказать</button>
      </div>
    </>
  );
}

function NotFound() {
  return (
    <>
      <h2>Страница не найдена</h2>
      <Link to="/">На главную</Link>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="menu" element={<Menu />} />
        <Route path="menu/:id" element={<DrinkPage />} />
        <Route path="thanks" element={<h2>Спасибо за заказ!</h2>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
