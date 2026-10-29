// React #9 · Самостоятельно · Язык интерфейса — решение
import { useState } from "react";
import { LangProvider, useLang } from "./LangContext";
import type { Lang } from "./texts";

function LangSelect() {
  const { lang, setLang, t } = useLang();
  return (
    <label>
      {t("lang")}{" "}
      <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
        <option value="ru">Русский</option>
        <option value="ky">Кыргызча</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}

function ProductCard({ title, onAdd }: { title: string; onAdd: () => void }) {
  const { t } = useLang();
  return (
    <li>
      <span>{title}</span>
      <button onClick={onAdd}>{t("add")}</button>
    </li>
  );
}

function Shop() {
  const { t } = useLang();
  const [count, setCount] = useState(0);
  return (
    <main>
      <header>
        <h1>{t("title")}</h1>
        <LangSelect />
      </header>
      <ul>
        {["Чайник", "Лампа"].map((title) => (
          <ProductCard key={title} title={title} onAdd={() => setCount(count + 1)} />
        ))}
      </ul>
      <p className="count">{t("cart")}: {count}</p>
    </main>
  );
}

export default function App() {
  return (
    <LangProvider>
      <Shop />
    </LangProvider>
  );
}
