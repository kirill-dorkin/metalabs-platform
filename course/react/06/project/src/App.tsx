import { useState } from "react";
import { start } from "./start";
import Pass from "./Pass";
import Teams from "./Teams";

export default function App() {
  // ▸ 1
  const [name, setName] = useState("");
  const [game, setGame] = useState("Футбол");
  const [size, setSize] = useState(2);
  const [live, setLive] = useState(false);
  const [teams, setTeams] = useState(start);
  const short = name.trim().length < 3;
  // ◂

  return (
    <main>
      <h1>Ночь игр</h1>
      <section className="show">
        // ▸ 2
        <Pass name={name} game={game} size={size} live={live} />
        <Teams teams={teams} />
        // ◂
      </section>
      <form
        // ▸ 7
        onSubmit={(e) => {
          e.preventDefault();
          setTeams([...teams, { name, game, size, live }]);
          setName("");
        }}
        // ◂
      >
        // ▸ 3
        <label>
          Команда
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        // ◂
        // ▸ 4
        <label>
          Игра
          <select value={game} onChange={(e) => setGame(e.target.value)}>
            <option>Футбол</option>
            <option>Гонки</option>
            <option>Шахматы</option>
          </select>
        </label>
        // ◂
        // ▸ 5
        <label>
          Сколько вас
          <input type="number" value={size}
            onChange={(e) => setSize(Number(e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={live}
            onChange={(e) => setLive(e.target.checked)} />
          Показать нас в эфире
        </label>
        // ◂
        // ▸ 6
        <button disabled={short}>Занять место</button>
        {short && <p className="hint">Название: от 3 букв</p>}
        // ◂
      </form>
    </main>
  );
}
