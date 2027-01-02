import { FormEvent, useEffect, useState } from "react";
import { socket } from "./socket";
import type { Lot } from "./types";

const som = (n: number) => n.toLocaleString("ru-RU") + " сом";

export default function App() {
  const [lot, setLot] = useState<Lot | null>(null);
  const [viewers, setViewers] = useState(0);
  const [sold, setSold] = useState<Lot | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  useEffect(() => {
    const showLot = (next: Lot) => {
      setLot(next);
      setError("");
    };
    socket.on("lot", showLot);
    socket.on("viewers", setViewers);
    socket.on("bid:error", setError);
    socket.on("sold", setSold);
    socket.connect();
    return () => {
      socket.off("lot", showLot);
      socket.off("viewers", setViewers);
      socket.off("bid:error", setError);
      socket.off("sold", setSold);
      socket.disconnect();
    };
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    socket.emit("bid", { name, amount: Number(amount) });
    setAmount("");
  }

  if (!lot) return <main><h1>Живой аукцион</h1><p>Подключаемся…</p></main>;
  return (
    <main>
      <h1>Живой аукцион</h1>
      <p className="viewers">Смотрят: {viewers}</p>
      <div className="lot">
        <h2>{lot.title}</h2>
        <p className="price">{som(lot.price)}</p>
        <p className="leader">{lot.leader ? "Ведёт: " + lot.leader : "Ставок ещё нет"}</p>
      </div>
      {sold ? (
        <p className="sold">Продано: {sold.leader}, {som(sold.price)}</p>
      ) : (
        <form onSubmit={submit}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ваше имя" aria-label="Ваше имя" required />
          <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Сумма" aria-label="Сумма" required />
          <button>Поставить</button>
        </form>
      )}
      {error && <p className="error">{error}</p>}
      <Feed />
    </main>
  );
}

// ── БОНУС: лента ставок со своей подпиской ──
function Feed() {
  const [bids, setBids] = useState<Lot[]>([]);

  useEffect(() => {
    const add = (lot: Lot) => lot.leader && setBids((prev) => [lot, ...prev].slice(0, 5));
    socket.on("lot", add);
    return () => {
      socket.off("lot", add);
    };
  }, []);

  return <ol className="feed">{bids.map((b) => <li key={b.price}>{b.leader}: {som(b.price)}</li>)}</ol>;
}
