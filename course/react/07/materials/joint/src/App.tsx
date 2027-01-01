// ═══════════════════════════════════════════════════════════════
//  React #7 · Практика · ТЗ: сайт кофейни
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//
//  Готово: src/main.tsx (BrowserRouter) и src/data.ts (напитки).
//  Импорт: import { Routes, Route, Link, NavLink, Outlet,
//          useParams, useNavigate, useLocation } from "react-router-dom";
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · МАРШРУТЫ (новое: Routes и Route) ───────────────────
// Что: компоненты Home (<h1>Кофейня</h1>) и Menu (<h1>Меню</h1>).
//      App возвращает:
//        <Routes>
//          <Route path="/" element={<Home />} />
//          <Route path="/menu" element={<Menu />} />
//        </Routes>
// Подсказка: допишите /menu в адресной строке — увидите «Меню».



// ── ШАГ 2 · ОБЩИЙ КАРКАС (Layout + Outlet + NavLink) ───────────
// Что: компонент Layout: <main>, <header> с <span className="logo">☕</span>
//      и <nav>: <NavLink to="/" end>Главная</NavLink>,
//      <NavLink to="/menu">Меню</NavLink>. Ниже — <Outlet />.
//      В Layout: const { pathname } = useLocation();
//      useEffect(() => console.log("Адрес: " + pathname), [pathname]);
//      Маршруты вложите: <Route path="/" element={<Layout />}>
//        <Route index element={<Home />} />  <Route path="menu" … />
// Проверка: Адрес: /



// ── ШАГ 3 · МЕНЮ — ССЫЛКИ ──────────────────────────────────────
// Что: в Menu — <ul>, на каждый напиток
//      <li key={d.id}><Link to={"/menu/" + d.id}>{d.title}</Link></li>.
// Действие: нажмите «Меню» в шапке.
// Проверка: Адрес: /menu
// Страница: у «Меню» в шапке — класс active (подсветка)



// ── ШАГ 4 · СТРАНИЦА НАПИТКА (новое: useParams) ────────────────
// Что: <Route path="menu/:id" element={<DrinkPage />} />.
//      В DrinkPage: const { id } = useParams();
//      const drink = drinks.find((d) => d.id === Number(id));
//      <h2>{drink.title}</h2>, <p className="price">{drink.price} сом</p>,
//      <p>{drink.about}</p>.
//      VS Code подчеркнёт drink: он может не найтись. Исправите в шаге 5.
// Действие: нажмите «Раф».
// Проверка: Адрес: /menu/2
// Страница: Раф, 280 сом



// ── ШАГ 5 · НЕТ ТАКОГО НАПИТКА ─────────────────────────────────
// Что: если drink не найден — <p className="muted">Нет такого напитка</p>.
// Подсказка: id из адреса — СТРОКА "2". Поэтому Number(id).
// Действие: в адресной строке откройте /menu/99.
// Проверка: Адрес: /menu/99
// Страница: Нет такого напитка



// ── ШАГ 6 · СТРАНИЦА 404 ───────────────────────────────────────
// Что: <Route path="*" element={<NotFound />} /> — если ничего не подошло
//      (обычно пишут последним — так легче читать).
//      NotFound: <h2>Страница не найдена</h2> и
//      <Link to="/">На главную</Link>.
// Действие: откройте /abc, потом нажмите «На главную».
// Проверка: Адрес: /abc
//           Адрес: /



// ── ШАГ 7 · НАЗАД К МЕНЮ (новое: useNavigate) ──────────────────
// Что: в DrinkPage: const navigate = useNavigate();
//      <button className="secondary" onClick={() => navigate("/menu")}>← К меню</button>
// Действие: «Меню» → «Латте» → «← К меню».
// Проверка: Адрес: /menu
//           Адрес: /menu/1
//           Адрес: /menu



// ── ШАГ 8 · ЗАКАЗ И СТРАНИЦА «СПАСИБО» ─────────────────────────
// Что: в DrinkPage кнопка «Заказать»: console.log("Заказ: " + drink.title)
//      и navigate("/thanks"). Маршрут thanks → <h2>Спасибо за заказ!</h2>.
// Подсказка: после if (!drink) пишите стрелкой: const order = () => { … }.
//            В function order() TypeScript снова решит, что drink
//            может быть undefined.
// Действие: «Раф» → «Заказать».
// Проверка: Адрес: /menu/2
//           Заказ: Раф
//           Адрес: /thanks
