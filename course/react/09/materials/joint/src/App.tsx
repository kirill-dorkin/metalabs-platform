// ═══════════════════════════════════════════════════════════════
//  React #9 · Практика вместе · ТЗ: тема и пользователь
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
//  Сегодня появятся новые файлы: src/ThemeContext.tsx и src/UserContext.tsx.
//  На уроке нужны шаги 1–5. Шаги 6–8 по желанию: в классе, если осталось
//  время, или дома.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ПРОБЛЕМА: ПЕРЕДАЧА ЧЕРЕЗ ВСЕХ ──────────────────────
// Что: в App — const [theme, setTheme] = useState<"light" | "dark">("light").
//      Дерево: App → Layout → Header → ThemeButton.
//      Header: <header><span className="logo">☕ Кофейня</span>…</header>.
//      ThemeButton: <button>Тёмная</button> / «Светлая» — переключает тему.
//      Передайте theme и onToggle через Layout и Header.
// Подсказка: Layout и Header сами тему не используют — только передают.
//            Это и есть «prop drilling». Дальше исправим.



// ── ШАГ 2 · КОНТЕКСТ (новое: createContext) ────────────────────
// Что: новый файл src/ThemeContext.tsx. Первая строка с импортом сразу для
//      шагов 2–4. ReactNode это тот же тип, что React.ReactNode из React #2:
//        import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
//
//        type Theme = "light" | "dark";
//        type ThemeValue = { theme: Theme; toggle: () => void };
//        const ThemeContext = createContext<ThemeValue | null>(null);



// ── ШАГ 3 · ПРОВАЙДЕР ──────────────────────────────────────────
// Что: там же export function ThemeProvider({ children }: { children: ReactNode }):
//        состояние theme, toggle(), и
//        useEffect: document.body.className = theme;
//                   console.log("Тема: " + theme);   — зависимость [theme]
//        return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
//      В App.tsx сверху: import { ThemeProvider } from "./ThemeContext";
//      В App оберните всё: <ThemeProvider><Layout /></ThemeProvider>.
// Проверка: Тема: light



// ── ШАГ 4 · СВОЙ ХУК useTheme ──────────────────────────────────
// Что: export function useTheme() {
//        const value = useContext(ThemeContext);
//        if (!value) throw new Error("useTheme — только внутри ThemeProvider");
//        return value;
//      }
// Зачем: TypeScript теперь знает, что value не null.



// ── ШАГ 5 · БЕЗ ПЕРЕДАЧИ ───────────────────────────────────────
// Что: уберите theme/onToggle из Layout и Header.
//      ThemeButton: const { theme, toggle } = useTheme().
//      useTheme допишите в импорт рядом с ThemeProvider.
//      Карточка <div className={"card " + theme}>Меню дня: латте</div> в Layout —
//      тоже через useTheme.
// Действие: нажмите «Тёмная».
// Проверка: Тема: dark



// ── ШАГ 6 · ВТОРОЙ КОНТЕКСТ: ПОЛЬЗОВАТЕЛЬ ──────────────────────
// Что: новый файл src/UserContext.tsx, устроен как ThemeContext.tsx: импорт,
//      тип, контекст, UserProvider и useUser(). Тип значения:
//        type UserValue = {
//          user: string | null;
//          login: (name: string) => void;
//          logout: () => void;
//        };
//      login: запоминает имя и console.log("Вход: " + name),
//      logout: user снова null и console.log("Выход").
//      В Header: <span className="user">{user ?? "Гость"}</span> и кнопка «Выйти»
//      (только если user есть). В Layout — LoginForm: input + «Войти».
//      Провайдеры можно вкладывать: <ThemeProvider><UserProvider>…
// Действие: введите «Айпери», «Войти», потом «Выйти».
// Проверка: Вход: Айпери
//           Выход



// ── ШАГ 7 · ПРИВЕТСТВИЕ ────────────────────────────────────────
// Что: в карточке — «Меню дня: латте» и, если user есть,
//      <p className="hello">Айпери, ваш латте −10%</p>.
//      Карточке нужны ОБА контекста — просто вызовите оба хука.



// ── ШАГ 8 · ТЕМА ЗАПОМИНАЕТСЯ ──────────────────────────────────
// Что: в ThemeProvider начальное значение темы берём из localStorage:
//        useState<Theme>(() => localStorage.getItem("theme") === "dark" ? "dark" : "light")
//      Тема хранится строкой, поэтому JSON.parse не нужен. После сравнения
//      может получиться только "dark" или "light", поэтому TypeScript согласен.
//      В эффекте сохраняем: localStorage.setItem("theme", theme).
// Действие: сохраните файл (тема снова светлая), нажмите «Тёмная»,
//           обновите страницу (F5).
// Проверка: Тема: light
//           Тема: dark
//           Тема: dark
// Страница: после F5 тема сразу тёмная (третья строка — уже после перезагрузки)
