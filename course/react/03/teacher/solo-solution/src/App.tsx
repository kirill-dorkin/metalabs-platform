// React #3 · Самостоятельно · Панель игрока — решение
import { useState } from "react";

export default function App() {
  const [hp, setHp] = useState(100);
  const [shield, setShield] = useState(false);
  const [items, setItems] = useState<string[]>(["меч"]);
  const [level, setLevel] = useState(1);
  const [player, setPlayer] = useState({ nick: "Новичок", clan: "" });

  function take() {
    const next = [...items, "зелье"];
    setItems(next);
    console.log("Инвентарь: " + next.join(", "));
  }

  function dropSword() {
    const next = items.filter((x) => x !== "меч");
    setItems(next);
    console.log("Инвентарь: " + next.join(", "));
  }

  return (
    <main>
      <h1>Игрок</h1>
      <p className="hp">Здоровье: {hp}</p>
      <div className="row">
        <button onClick={() => setHp(Math.max(0, hp - 30))}>Урон −30</button>
        <button onClick={() => setHp(Math.min(100, hp + 50))}>Лечить +50</button>
        <button onClick={() => setShield(!shield)}>Щит</button>
      </div>
      <p className="shield">{shield ? "Щит включён" : "Щита нет"}</p>
      <div className="row">
        <button onClick={take}>Взять зелье</button>
        <button onClick={dropSword}>Выбросить меч</button>
      </div>
      <p className="items">Предметов: {items.length}</p>
      <button
        onClick={() => {
          setLevel((prev) => prev + 1);
          setLevel((prev) => prev + 1);
        }}
      >
        +2 уровня
      </button>
      <p className="level">Уровень: {level}</p>
      <button onClick={() => setPlayer({ ...player, clan: "KG" })}>Вступить в клан</button>
      <p className="nick">
        {player.nick}
        {player.clan && " [" + player.clan + "]"}
      </p>
    </main>
  );
}
