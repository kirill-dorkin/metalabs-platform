// ═══════════════════════════════════════════════════════════════
//  React #10 · Практика вместе · ТЗ: каталог без лишней работы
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
//  Готово: src/data.ts — 2000 товаров.
//  Импорт: import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · АВТОФОКУС (новое: useRef для элемента) ─────────────
// Что: <main>, <h1>Каталог</h1>. const inputRef = useRef<HTMLInputElement>(null).
//      <input ref={inputRef} placeholder="Поиск" value={query} onChange={…} />
//      useEffect(() => { inputRef.current?.focus(); }, []);
// Страница: курсор уже в поле поиска



// ── ШАГ 2 · ФИЛЬТР ─────────────────────────────────────────────
// Что: функция ВНЕ компонента:
//        function filterProducts(list: Product[], q: string) {
//          console.log("Фильтруем");
//          return list.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()));
//        }
//      В App: const visible = filterProducts(products, query);
//      <p className="found">Найдено: {visible.length}</p>
// Проверка: Фильтруем
// Страница: Найдено: 2000



// ── ШАГ 3 · СПИСОК-КОМПОНЕНТ ───────────────────────────────────
// Что: function ProductList({ items, onPick }: { items: Product[]; onPick: (p: Product) => void })
//      — console.log("Рендер списка"); <ul> из первых 10 (items.slice(0, 10)),
//      в строке <button>{p.title}</button> → onPick(p).
//      В App: состояние picked (string), <p className="picked">Выбран: …</p>.
// Проверка: Рендер списка



// ── ШАГ 4 · ПРОБЛЕМА: ТЕМА ─────────────────────────────────────
// Что: состояние dark (boolean), кнопка «Тема» переключает,
//      <main className={dark ? "dark" : ""}>.
// Подсказка: нажмите «Тема» — в консоли снова «Фильтруем» и «Рендер списка»,
//            хотя поиск не менялся. 2000 товаров перебираются зря. Чиним.



// ── ШАГ 5 · useMemo — ЗАПОМНИТЬ ВЫЧИСЛЕНИЕ ─────────────────────
// Что: const visible = useMemo(() => filterProducts(products, query), [query]);
// Действие: введите «лам».
// Проверка: Фильтруем
//           Рендер списка
// Страница: Найдено: 500
// Подсказка: пара строк выходит на каждую букву, всего три раза.
//            Нажмите «Тема»: «Фильтруем» больше нет, это и есть useMemo.



// ── ШАГ 6 · memo — НЕ ПЕРЕРИСОВЫВАТЬ СПИСОК ────────────────────
// Что: const ProductList = memo(function ProductList({ items, onPick }: …) { … });
// Подсказка: нажмите «Тема» — «Рендер списка» всё ещё есть! Почему?
//            onPick — новая функция при каждом рендере App.



// ── ШАГ 7 · useCallback И СЧЁТЧИК В useRef ─────────────────────
// Что: const picks = useRef(0);   — число, которое НЕ вызывает рендер
//      const handlePick = useCallback((p: Product) => {
//        picks.current += 1;
//        setPicked(p.title);
//        console.log("Выбран: " + p.title + " (выборов: " + picks.current + ")");
//      }, []);
//      <ProductList items={visible} onPick={handlePick} />
// Действие: нажмите «Тема» (в консоли — ничего), потом «Лампа 1».
// Проверка: Выбран: Лампа 1 (выборов: 1)



// ── ШАГ 8 · ОЧИСТИТЬ И ВЕРНУТЬ ФОКУС ───────────────────────────
// Что: кнопка «Очистить»: setQuery("") и inputRef.current?.focus().
// Действие: введите «лам», потом нажмите «Очистить».
// Проверка: Фильтруем
//           Рендер списка
// Страница: Найдено: 2000, курсор снова в поле
