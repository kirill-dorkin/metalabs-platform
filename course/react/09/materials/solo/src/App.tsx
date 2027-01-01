// ═══════════════════════════════════════════════════════════════
//  React #9 · Самостоятельно · ТЗ: язык интерфейса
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
//  Готово: src/texts.ts — словарь на трёх языках (ru, ky, en).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КОНТЕКСТ ЯЗЫКА ─────────────────────────────────────
// Что: новый файл src/LangContext.tsx. Сначала импорт, сразу для шагов 1 и 2:
//        import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
//        import { texts, type Lang, type TextKey } from "./texts";
//
//        type LangValue = { lang: Lang; setLang: (l: Lang) => void; t: (key: TextKey) => string };
//        const LangContext = createContext<LangValue | null>(null);



// ── ШАГ 2 · ПРОВАЙДЕР И ПЕРЕВОД ────────────────────────────────
// Что: LangProvider — состояние lang ("ru"), функция t(key) => texts[lang][key],
//      useEffect: console.log("Язык: " + lang), зависимость [lang].
//      useLang() — useContext + ошибка вне провайдера.
//      В App.tsx сверху: import { LangProvider } from "./LangContext";
//      В App: <LangProvider><Shop /></LangProvider>.
// Проверка: Язык: ru



// ── ШАГ 3 · ЗАГОЛОВОК ──────────────────────────────────────────
// Что: Shop — <main>, <header>, в нём <h1>{t("title")}</h1>.
// Страница: Магазин



// ── ШАГ 4 · ВЫБОР ЯЗЫКА ────────────────────────────────────────
// Что: компонент LangSelect в header: <label>{t("lang")} <select value={lang}
//      onChange={(e) => setLang(e.target.value as Lang)}>: ru «Русский»,
//      ky «Кыргызча», en «English».
// Действие: выберите English.
// Проверка: Язык: en
// Страница: Shop



// ── ШАГ 5 · КАРТОЧКИ ТОВАРОВ ───────────────────────────────────
// Что: ProductCard({ title }) — <li><span>{title}</span><button>{t("add")}</button></li>.
//      Два товара: «Чайник», «Лампа». Кнопки переводятся сами — карточкам
//      язык НЕ передаём через props.
// Страница: кнопки «Add to cart»



// ── ШАГ 6 · СЧЁТЧИК ────────────────────────────────────────────
// Что: в Shop — состояние count, кнопка в карточке вызывает onAdd.
//      <p className="count">{t("cart")}: {count}</p>.
// Действие: выберите Кыргызча, нажмите «Себетке» два раза.
// Проверка: Язык: ky
// Страница: Себетте: 2



// ── ШАГ 7 · ЯЗЫК ЗАПОМИНАЕТСЯ ──────────────────────────────────
// Что: в LangProvider начальный lang берём из localStorage:
//        useState<Lang>(() => (localStorage.getItem("lang") ?? "ru") as Lang)
//      Язык хранится строкой, поэтому JSON.parse не нужен. В первый раз там
//      ничего нет: берём "ru". Запись as Lang та же, что в шаге 4.
//      В том же эффекте сохраняем: localStorage.setItem("lang", lang).
// Действие: выберите Кыргызча, потом обновите страницу (F5).
// Проверка: Язык: ky
// Страница: Дүкөн



// ── ШАГ 8 · АТРИБУТ lang У СТРАНИЦЫ ────────────────────────────
// Что: в том же эффекте — document.documentElement.lang = lang
//      (браузеру и экранным читалкам важно знать язык).
// Действие: выберите Русский.
// Проверка: Язык: ru
