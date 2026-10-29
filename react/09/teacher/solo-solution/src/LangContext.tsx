// Язык интерфейса: контекст, провайдер и хук
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { texts, type Lang, type TextKey } from "./texts";

type LangValue = { lang: Lang; setLang: (l: Lang) => void; t: (key: TextKey) => string };

const LangContext = createContext<LangValue | null>(null);

function savedLang(): Lang {
  const v = localStorage.getItem("lang");
  return v === "ky" || v === "en" ? v : "ru";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(savedLang);

  useEffect(() => {
    localStorage.setItem("lang", lang);
    document.documentElement.lang = lang;
    console.log("Язык: " + lang);
  }, [lang]);

  const t = (key: TextKey) => texts[lang][key];

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const value = useContext(LangContext);
  if (!value) throw new Error("useLang — только внутри LangProvider");
  return value;
}
