// Всё здесь готово: станок, коробка с нитками и счётчик
import { useEffect, useRef, useState, type ReactNode } from "react";
import { hand, take } from "./counter";
import { threads, work } from "./ornament";

// Станок: onStart зовёт один раз, перед первым стежком линии
export function Loom({ onStart, children }: { onStart: () => void; children: ReactNode }) {
  useEffect(() => {
    const stop = () => { hand.down = false; };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  return (
    <div
      className="rug"
      onPointerDownCapture={() => { hand.down = true; onStart(); }}
      onClickCapture={(e) => { if (e.detail === 0) onStart(); }}
    >
      {children}
    </div>
  );
}

const names = ["Жёлтая", "Синяя", "Белая", "Зелёная", "Красная", "Тёмная"];

// Коробка сама помнит, какая нитка отмечена. Ковру она отдаёт только цвет
export function Threads({ onPick }: { onPick: (color: string) => void }) {
  const [now, setNow] = useState(threads[0]);
  return (
    <div className="threads">
      {threads.map((color, i) => (
        <button key={color} style={{ background: color }} aria-label={(names[i] ?? "Своя") + " нитка"} aria-pressed={color === now}
          onClick={() => { setNow(color); onPick(color); }} />
      ))}
    </div>
  );
}

export function Counter() {
  const cells = useRef<HTMLElement>(null);
  const times = useRef<HTMLElement>(null);
  useEffect(() => {
    if (cells.current) cells.current.textContent = String(take());
    if (times.current) times.current.textContent = String(work.times);
  });
  return (
    <p className="counter">
      React перерисовал клеток: <b ref={cells}>0</b><br />
      Расчётов узора: <b ref={times}>0</b>
    </p>
  );
}
