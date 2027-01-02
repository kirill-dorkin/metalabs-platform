import { useState } from "react";
import { startRooms } from "./rooms";

export default function App() {
  const [rooms, setRooms] = useState(startRooms);

  // Готово: включить или выключить лампу в комнате.
  const toggle = (id: number) =>
    setRooms(rooms.map((room) => (room.id === id ? { ...room, on: !room.on } : room)));

  return (
    <main className="min-h-screen p-6 dark:bg-slate-950 dark:text-white">
      <h1 className="font-display text-4xl">Умный дом</h1>
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rooms.map((room) => (
          <article
            key={room.id}
            className={`rounded-2xl border border-slate-300 p-6 ${room.on ? "bg-lamp text-black" : ""}`}
          >
            <h2 className="text-xl font-bold">{room.name}</h2>
            <p>{room.online ? (room.on ? "Горит" : "Выключено") : "Нет связи"}</p>
            <button
              onClick={() => toggle(room.id)}
              disabled={!room.online}
              className="mt-4 w-full rounded-xl bg-slate-800 p-3 text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {room.on ? "Выключить" : "Включить"}
            </button>
          </article>
        ))}
      </section>
    </main>
  );
}
