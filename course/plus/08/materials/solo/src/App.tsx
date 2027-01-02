import { useState } from "react";
import { startRooms } from "./rooms";

export default function App() {
  const [rooms, setRooms] = useState(startRooms);

  // Готово: включить или выключить лампу в комнате.
  const toggle = (id: number) =>
    setRooms(rooms.map((room) => (room.id === id ? { ...room, on: !room.on } : room)));

  return (
    <main>
      <h1>Умный дом</h1>
      <section>
        {rooms.map((room) => (
          <article key={room.id}>
            <h2>{room.name}</h2>
            <p>{room.online ? (room.on ? "Горит" : "Выключено") : "Нет связи"}</p>
            <button onClick={() => toggle(room.id)}>{room.on ? "Выключить" : "Включить"}</button>
          </article>
        ))}
      </section>
    </main>
  );
}
