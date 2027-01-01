// Клетка готова: рисует цвет, зовёт onSew и сообщает счётчику, что её нарисовали заново
import { useEffect, useRef } from "react";
import { count, hand } from "./counter";

export type SquareProps = { color: string; n: number; onSew: (n: number) => void };

export default function Square({ color, n, onSew }: SquareProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => count(ref.current));

  return (
    <button
      ref={ref}
      className="stitch"
      style={{ background: color }}
      aria-label={"Клетка " + (n + 1)}
      onPointerDown={(e) => {
        // палец должен свободно переходить на соседние клетки
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        onSew(n);
      }}
      onPointerEnter={() => { if (hand.down) onSew(n); }}
      onClick={(e) => { if (e.detail === 0) onSew(n); }}
    />
  );
}
