import { useEffect, useState } from "react";
import Days from "./Days";
import Program from "./Program";
import Projector from "./Projector";
import type { Film } from "./Program";

type Status = "loading" | "ok" | "error";

export default function App() {
  // ▸ 1
  const [day, setDay] = useState("friday");
  const [films, setFilms] = useState<Film[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [now, setNow] = useState(0);
  const [show, setShow] = useState(false);
  // ◂

  // ▸ 3
  useEffect(() => {
    setStatus("loading");
    fetch("/" + day + ".json")
      .then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then((data) => {
        setFilms(data);
        setNow(0);
        setStatus("ok");
      })
      .catch(() => setStatus("error"));
  }, [day]);
  // ◂

  // ▸ 6
  useEffect(() => {
    if (!show) return;
    const id = setInterval(() => setNow((prev) => prev + 1), 3000);
    return () => clearInterval(id);
  }, [show]);
  // ◂

  return (
    <main>
      <h1>Кино на крыше</h1>
      // ▸ 4
      <Days day={day} busy={status === "loading"} onPick={setDay} />
      // ◂
      // ▸ 5
      <button className={show ? "play on" : "play"}
        onClick={() => setShow(!show)}>
        {show ? "Включить свет" : "Начать показ"}
      </button>
      // ◂
      <section className="hall">
        // ▸ 2
        {status === "loading" && <Projector />}
        {status === "error" && <p className="empty">Афишу ещё не повесили</p>}
        {status === "ok" && (
          <Program films={films} now={now} onPick={setNow} />
        )}
        // ◂
      </section>
    </main>
  );
}
