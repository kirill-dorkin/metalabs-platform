import { STATION, type Planet } from "./data";
import { settings } from "./settings";
import Degrees from "./Degrees";

// ▸ 1
export default async function Home() {
  const answer = await fetch(STATION, settings);
  const { scan, planets } = await answer.json();
  return (
    <main>
      <h1>Замер {scan}</h1>
      {planets.map((p: Planet) => (
        <section key={p.id}>
          <h2>{p.emoji} {p.name}</h2>
          <Degrees value={p.temp} />
          <p>{p.wind}</p>
        </section>
      ))}
    </main>
  );
}
// ◂
