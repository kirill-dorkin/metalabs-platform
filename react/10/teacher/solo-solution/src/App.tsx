// React #10 · Самостоятельно · Секундомер — решение
import { useEffect, useRef, useState } from "react";

function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        console.log("Таймер очищен");
      }
    };
  }, []);

  function start() {
    if (intervalRef.current !== null) return;
    intervalRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
  }

  function stop() {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
      console.log("Стоп: " + seconds + " с");
    }
  }

  function lap() {
    setLaps([...laps, seconds]);
    console.log("Круг " + (laps.length + 1) + ": " + seconds + " с");
  }

  function reset() {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setSeconds(0);
    setLaps([]);
  }

  return (
    <>
      <h2>Секундомер</h2>
      <p className="timer">{seconds} с</p>
      <div className="row">
        <button onClick={start}>Старт</button>
        <button onClick={stop}>Стоп</button>
        <button onClick={lap}>Круг</button>
        <button className="secondary" onClick={reset}>Сброс</button>
      </div>
      <ol className="laps">
        {laps.map((s, i) => (
          <li key={i}>{s} с</li>
        ))}
      </ol>
    </>
  );
}

export default function App() {
  const [show, setShow] = useState(true);
  const nameRef = useRef<HTMLInputElement>(null);

  return (
    <main>
      <div className="row">
        <input ref={nameRef} placeholder="Имя" />
        <button className="secondary" onClick={() => nameRef.current?.focus()}>Изменить имя</button>
        <button className="secondary" onClick={() => setShow(!show)}>{show ? "Скрыть" : "Показать"}</button>
      </div>
      {show && <Stopwatch />}
    </main>
  );
}
