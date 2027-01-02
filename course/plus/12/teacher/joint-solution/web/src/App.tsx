import { FormEvent, useEffect, useState } from "react";
import { socket } from "./socket";
import type { Order } from "./types";

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drink, setDrink] = useState("");

  useEffect(() => {
    const addOrder = (order: Order) => setOrders((prev) => [...prev, order]);
    const markReady = (id: number) => setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ready: true } : o)));
    socket.on("orders", setOrders);
    socket.on("order:new", addOrder);
    socket.on("order:ready", markReady);
    socket.connect();
    return () => {
      socket.off("orders", setOrders);
      socket.off("order:new", addOrder);
      socket.off("order:ready", markReady);
      socket.disconnect();
    };
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!drink.trim()) return;
    socket.emit("order:add", { drink: drink.trim() });
    setDrink("");
  }

  return (
    <main>
      <h1>Экран заказов</h1>
      <form onSubmit={submit}>
        <input value={drink} onChange={(e) => setDrink(e.target.value)} placeholder="Напиток" aria-label="Напиток" />
        <button>Добавить</button>
      </form>
      <ul>
        {orders.map((o) => (
          <li key={o.id} className={o.ready ? "ready" : ""}>
            <span>#{o.id} {o.drink}</span>
            {!o.ready && <button onClick={() => socket.emit("order:ready", o.id)}>Готово</button>}
          </li>
        ))}
      </ul>
    </main>
  );
}
