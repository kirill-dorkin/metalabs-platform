import { useState } from "react";
import Samsa from "./Samsa";
import Team from "./Team";

export default function App() {
  // ▸ 1
  const [money, setMoney] = useState(0);
  const [power, setPower] = useState(1);
  const [team, setTeam] = useState<string[]>([]);
  const [sesame, setSesame] = useState(false);
  // ◂

  return (
    <main>
      <h1>Самса-кликер</h1>
      <section className="table">
        // ▸ 2
        <h2>{money} сом</h2>
        <button className="samsa" onClick={() => setMoney(money + power)}>
          <Samsa sesame={sesame} />
        </button>
        <p>За клик: {power} сом</p>
        // ◂
      </section>
      <section className="shop">
        // ▸ 3
        <Team people={team} />
        <button className="cook" disabled={money < 10} onClick={() => {
          setMoney((prev) => prev - 10);
          setPower((prev) => prev + 1);
          setTeam([...team, "повар"]);
        }}>Повар: 10 сом</button>
        // ◂
        // ▸ 4
        <button className="oven" disabled={money < 50} onClick={() => {
          setMoney((prev) => prev - 50);
          setPower((prev) => prev + 5);
          setTeam([...team, "тандыр"]);
        }}>Тандыр: 50 сом</button>
        // ◂
        // ▸ 5
        <button className="seeds" onClick={() => setSesame(!sesame)}>
          Кунжут
        </button>
        // ◂
        // ▸ 6
        {power >= 10 && <p className="award">Вы самса-магнат!</p>}
        // ◂
      </section>
    </main>
  );
}
