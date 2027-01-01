import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Art from "./Art";
import { art, lights } from "./art-list";
import Canvas from "./Canvas";
import Shade from "./Shade";

// ▸ 1
function useLoop(size: number) {
  const [i, setI] = useState(0);
  const next = () => setI((prev) => (prev + 1) % size);
  return [i, next, setI] as const;
}
// ◂

export default function App() {
  // ▸ 2
  const [light, turn] = useLoop(3);
  const [now, next, show] = useLoop(art.length);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.className = "light-" + light;
  }, [light]);
  // ◂

  return (
    <main>
      <header>
        <h1>Музей оживших картин</h1>
        // ▸ 3
        <button onClick={turn}>Свет: {lights[light]}</button>
        // ◂
      </header>
      <section className="wall">
        // ▸ 4
        {art.map((item, i) => (
          <button key={item.name} onClick={() => {
            show(i);
            setOpen(true);
          }}>
            <Art name={item.name} />
            <b>{item.title}</b>
          </button>
        ))}
        // ◂
      </section>
      // ▸ 5
      {open && createPortal(
        <Shade onClose={() => setOpen(false)}>
          <Canvas item={art[now]} />
          <button onClick={next}>Следующая</button>
        </Shade>,
        document.body
      )}
      // ◂
    </main>
  );
}
