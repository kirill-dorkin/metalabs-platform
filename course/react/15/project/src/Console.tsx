// Корпус приставки готов: экран и панель приходят внутрь как children. Кнопка A сообщает игре, что пора прыгать
import type { ReactNode } from "react";

export const press = () => window.dispatchEvent(new Event("press-a"));

export default function Console({ children }: { children: ReactNode }) {
  return (
    <section className="console" aria-label="Игровая приставка">
      {children}
      <svg className="pad" viewBox="0 0 76 76" aria-hidden="true">
        <path d="M27 4h22a4 4 0 0 1 4 4v15h15a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H53v15a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4V53H8a4 4 0 0 1-4-4V27a4 4 0 0 1 4-4h15V8a4 4 0 0 1 4-4z" fill="#2b2a33" />
        <circle cx="38" cy="38" r="8" fill="#45434f" />
      </svg>
      <button className="a" onClick={press} aria-label="Кнопка A: старт и прыжок">A</button>
    </section>
  );
}
