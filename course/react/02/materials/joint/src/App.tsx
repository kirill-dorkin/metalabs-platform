// ═══════════════════════════════════════════════════════════════
//  React #2 · Практика вместе · ТЗ: карточки меню
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//  Компоненты создаём в папке src/components/ — каждый в своём файле,
//  с export default. App импортирует их: import Header from "./components/Header".
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ШАПКА (новое: props) ───────────────────────────────
// Что: components/Header.tsx — type HeaderProps = { title: string },
//      function Header({ title }: HeaderProps) → <header><h1>{title}</h1></header>.
//      App: export default function App() → <main> с
//      <Header title="Кофейня «Утро»" />.
// Страница: заголовок «Кофейня «Утро»».



// ── ШАГ 2 · КАРТОЧКА (тип props) ───────────────────────────────
// Что: components/ProductCard.tsx — props title (string) и price (number).
//      Возвращает <article> с <h3>{title}</h3> и <p>{price} сом</p>.
//      В App три карточки: Латте 250, Капучино 230, Раф 280.
// Страница: три карточки с ценами.



// ── ШАГ 3 · ЗНАЧОК (новое: children) ───────────────────────────
// Что: components/Badge.tsx — props children: React.ReactNode,
//      возвращает <span>{children}</span>.
//      Пока проверьте в App: <Badge>Новинка</Badge> — и уберите.



// ── ШАГ 4 · ХИТ (необязательный prop) ──────────────────────────
// Что: в ProductCard — isHit?: boolean, по умолчанию false.
//      Если isHit — <Badge>Хит</Badge> под названием. Хит — у Рафа.
// Страница: значок «Хит» только у Рафа.



// ── ШАГ 5 · СТИЛИ (новое: CSS Modules) ─────────────────────────
// Что: components/ProductCard.module.css — .card (фон белый,
//      скругление 16px, отступ 16px) и .price (жирный 800).
//      import styles from "./ProductCard.module.css";
//      className={styles.card} у article, {styles.price} у цены.
//      В DevTools посмотрите, во что превратилось имя класса.
// Страница: карточки стали белыми, со скруглёнными углами и отступом
//           внутри, цена жирная.



// ── ШАГ 6 · ВЫБРАТЬ (новое: функция в props) ───────────────────
// Что: в ProductCard prop onSelect: (title: string) => void и кнопка
//      «Выбрать» с onClick={() => onSelect(title)}.
//      В App: const handleSelect = (title: string) =>
//      console.log("Выбран: " + title). Передайте её каждой карточке.
// Действие: нажмите «Выбрать» у Рафа.
// Проверка: Выбран: Раф



// Шаги 7 и 8 для тех, кто успел: новых тем в них нет.

// ── ШАГ 7 · РАЗДЕЛ (кто успел: обёртка с children) ─────────────
// Что: components/Section.tsx: props title и children.
//      <section><h2>{title}</h2>{children}</section>.
//      Оберните три карточки в <Section title="Кофе">.
// Страница: заголовок раздела «Кофе» над карточками.



// ── ШАГ 8 · ПОДВАЛ (кто успел: значение по умолчанию) ──────────
// Что: components/Footer.tsx: prop year?: number, по умолчанию 2026,
//      <footer>© {year} Кофейня</footer>. Вставьте <Footer /> без props.
// Страница: © 2026 Кофейня
