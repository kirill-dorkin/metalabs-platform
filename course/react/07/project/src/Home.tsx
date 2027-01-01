import { Link, useSearchParams } from "react-router-dom";
import Player from "./Player";
import { band } from "./band";

export default function Home() {
  // ▸ 5
  const [params, setParams] = useSearchParams();
  const light = params.get("light") ?? "gold";
  // ◂

  return (
    <section className="stage">
      <h1>Тоо Жели</h1>
      <p>Фолк-рок из Бишкека</p>
      <div className="players">
        // ▸ 3
        {band.map((m) => (
          <Link key={m.id} to={"/band/" + m.id}>
            <Player id={m.id} />
            {m.name}
          </Link>
        ))}
        // ◂
      </div>
      <div className="lamps">
        // ▸ 6
        <div className={"rays " + light} />
        <button onClick={() => setParams({ light: "red" })}>Красный</button>
        <button onClick={() => setParams({ light: "blue" })}>Синий</button>
        // ◂
      </div>
    </section>
  );
}
