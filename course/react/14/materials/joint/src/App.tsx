// ═══════════════════════════════════════════════════════════════
//  React #14 · Практика урока · ТЗ: кофейня — хуки, модалка, ошибки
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
//  «Сервер»: public/menu.json и public/promo.json.
//  Свои хуки — в папке src/hooks/, модалка — src/Modal.tsx,
//  ловушка ошибок — src/ErrorBoundary.tsx.
//
//  В классе главные шаги 1, 2, 3, 5, 7 и 8. Шаги 4 и 6 делайте, если
//  успели, или дома. Код шагов 1 и 7 можно скопировать отсюда: выделите
//  его и снимите комментарии (Ctrl + /, на Mac Cmd + /).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ПЕРВЫЙ СВОЙ ХУК: useToggle ─────────────────────────
// Что: src/hooks/useToggle.ts:
//        import { useState } from "react";
//        export function useToggle(initial = false) {
//          const [on, setOn] = useState(initial);
//          const toggle = () => setOn((v) => !v);
//          return [on, toggle] as const;
//        }
//      В App: <main><h1>Кофейня</h1>, const [showInfo, toggleInfo] = useToggle().
//      Кнопка «О нас» → toggleInfo, если showInfo — <p className="info">Работаем с 8:00</p>.
// Действие: «О нас».
// Страница: Работаем с 8:00



// ── ШАГ 2 · useLocalStorage<T> (generic, TS #4) ────────────────
// Что: src/hooks/useLocalStorage.ts — export function useLocalStorage<T>(key: string, initial: T)
//      — как на слайде. В useState<T>(() => { … }) прочитайте
//      const saved = localStorage.getItem(key); если saved === null,
//      верните initial, иначе JSON.parse(saved).
//      useEffect сохраняет; return [value, setValue] as const.
//      В App: const [cups, setCups] = useLocalStorage("cups", 0);
//      <p className="cups">Выпито чашек: {cups}</p>, кнопка «+1 чашка».
// Действие: «+1 чашка» два раза, F5.
// Страница: Выпито чашек: 2



// ── ШАГ 3 · useFetch<T> ────────────────────────────────────────
// Что: src/hooks/useFetch.ts — export function useFetch<T>(url: string):
//      состояния data (T | null), status ("loading" | "ok" | "error"), error;
//      useEffect с [url]: внутри async function load(), как на слайде:
//      fetch, res.ok, ignore-флаг (React #5). Текст ошибки:
//        load().catch((e) => { setError(e.message); setStatus("error"); });
//      return { data, status, error }.
//      В App: const menu = useFetch<Drink[]>("/menu.json");
//      type Drink = { id: number; title: string; price: number }.
//      <ul className="menu"> — «название — цена сом» и кнопка «Заказать».
//      Пока грузится: <p className="status">Загрузка…</p>,
//      если ошибка: <p className="error">{menu.error}</p>.
// Действие: обновите страницу.
// Страница: «Загрузка…» мелькнула, потом Латте — 250 сом и ещё два напитка



// ── ШАГ 4 · ОДИН ХУК — ДВА СОСТОЯНИЯ ───────────────────────────
// Если успели.
// Что: const promo = useFetch<{ text: string; until: string }>("/promo.json");
//      <p className="promo">{promo.data?.text}</p>.
// Подсказка: у каждого вызова хука — СВОЁ состояние. Хук делится логикой,
//            а не данными.
// Страница: Второй латте — за полцены



// ── ШАГ 5 · МОДАЛКА ЧЕРЕЗ ПОРТАЛ ───────────────────────────────
// Что: src/Modal.tsx — function Modal({ title, onClose, children }) — возвращает
//        createPortal(<div className="overlay" onClick={onClose}>
//          <div className="modal" onClick={(e) => e.stopPropagation()}>
//            <h2>{title}</h2>{children}<button onClick={onClose}>Закрыть</button>
//          </div></div>, document.body);
//      В App: const [order, setOrder] = useState<Drink | null>(null);
//      «Заказать» → setOrder(drink); если order — <Modal title={order.title} onClose={() => setOrder(null)}>
//      <p>{order.price} сом</p></Modal>.
// Действие: «Заказать» у Рафа.
// Страница: окно «Раф» — в DOM оно в конце <body>, а не внутри <main>



// ── ШАГ 6 · ESCAPE ЗАКРЫВАЕТ ───────────────────────────────────
// Если успели.
// Что: в Modal — useEffect: window.addEventListener("keydown", onKey),
//      Escape → onClose(); в очистке removeEventListener с той же onKey.
//      Поэтому у функции есть имя onKey, а тип её параметра KeyboardEvent,
//      без «React.» впереди (как в домашнем React #10).
//      В App onClose: setOrder(null) и console.log("Модалка закрыта").
//      Оберните onClose в useCallback(…, []) (React #10) — иначе эффект модалки переподписывается на каждый рендер.
// Действие: Escape.
// Проверка: Модалка закрыта



// ── ШАГ 7 · ЛОВУШКА ОШИБОК (Error Boundary) ────────────────────
// Что: src/ErrorBoundary.tsx — классовый компонент (единственный случай,
//      где без класса нельзя):
//        import { Component, type ReactNode } from "react";
//        export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
//          state = { hasError: false };
//          static getDerivedStateFromError() { return { hasError: true }; }
//          componentDidCatch(error: Error) { console.log("Поймали: " + error.message); }
//          render() { return this.state.hasError
//            ? <p className="fallback">Отзывы временно недоступны</p> : this.props.children; }
//        }
// Страница: пока ничего нового, ловушку проверите в шаге 8



// ── ШАГ 8 · СЛОМАТЬ ВИДЖЕТ ─────────────────────────────────────
// Что: Rating({ stars }) — если stars > 5: throw new Error("Рейтинг больше 5");
//      иначе <p className="rating">{"★".repeat(stars)}</p>.
//      В App: состояние stars (5), <ErrorBoundary><Rating stars={stars} /></ErrorBoundary>,
//      кнопка «Сломать рейтинг» → setStars(6).
// Действие: «Сломать рейтинг».
// Проверка: Поймали: Рейтинг больше 5
// Страница: «Отзывы временно недоступны», а меню и кнопки работают
// Подсказка: React ещё напечатает в консоли красную ошибку — так и должно быть.
