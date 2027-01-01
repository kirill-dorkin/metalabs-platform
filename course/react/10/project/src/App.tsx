import { memo, useCallback, useMemo, useRef, useState, type FC } from "react";
import { clean, mirror, start, threads } from "./ornament";
import Square, { type SquareProps } from "./Square";
import { Counter, Loom, Threads } from "./Tools";

// Стежок это одна клетка ковра. Сначала это обычный компонент Square
let Stitch: FC<SquareProps> = Square;
// ▸ 3
Stitch = memo(Square);
// ◂

export default function App() {
  // quarter это цвета одной четверти ковра, 64 клетки
  const [quarter, setQuarter] = useState(start);
  // цвет стены к узору не относится
  const [plum, setPlum] = useState(false);
  // ▸ 1
  const thread = useRef(threads[0]);
  const past = useRef<string[][]>([]);
  const rug = useMemo(() => mirror(quarter), [quarter]);
  const sew = useCallback((n: number) => {
    const color = thread.current;
    setQuarter((prev) => prev.map((old, i) => (i === n ? color : old)));
  }, []);
  // ◂

  return (
    <main className={plum ? "plum" : ""}>
      <h1>Мастерская шырдака</h1>
      <div className="tools">
        // ▸ 4
        <Threads onPick={(color) => { thread.current = color; }} />
        // ◂
        // ▸ 5
        <button onClick={() => {
          const last = past.current.pop();
          if (last) setQuarter(last);
        }}>Назад</button>
        // ◂
        // ▸ 6
        <button onClick={() => {
          past.current.push(quarter);
          setQuarter(clean);
        }}>Новый ковёр</button>
        // ◂
      </div>
      <section className="wall">
        // ▸ 2
        <Loom onStart={() => past.current.push(quarter)}>
          {rug.map((cell, i) => (
            <Stitch key={i} color={cell.color} n={cell.n} onSew={sew} />
          ))}
        </Loom>
        // ◂
      </section>
      <div className="foot">
        <Counter />
        <button onClick={() => setPlum(!plum)}>Стена</button>
      </div>
    </main>
  );
}
