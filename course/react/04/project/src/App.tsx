import { useState } from "react";
import Card from "./Card";
import Hiker from "./Hiker";
import Mountains from "./Mountains";
import { allThings } from "./things";

export default function App() {
  // ▸ 1
  const [things, setThings] = useState(allThings);
  const home = things.filter((t) => !t.packed);
  const bag = things.filter((t) => t.packed);
  const kg = bag.reduce((sum, t) => sum + t.kg, 0);

  function move(id: number) {
    setThings(things.map((t) =>
      t.id === id ? { ...t, packed: !t.packed } : t
    ));
  }
  // ◂

  return (
    <main>
      <section className="peak">
        <Mountains />
        <h1>Рюкзак в горы</h1>
        <p>Соберите ровно 10 кг</p>
        // ▸ 4
        <Hiker kg={kg} />
        <p className="kg">{kg} из 10 кг</p>
        {kg === 10 && <p className="win">Вы на вершине!</p>}
        // ◂
      </section>
      <section className="home">
        <h2>Дома</h2>
        // ▸ 2
        <ul>
          {home.map((t) => (
            <Card key={t.id} thing={t} onClick={() => move(t.id)} />
          ))}
        </ul>
        // ◂
      </section>
      <section className="bag">
        <h2>В рюкзаке</h2>
        // ▸ 3
        {bag.length === 0 && <p>Пока пусто</p>}
        <ul>
          {bag.map((t) => (
            <Card key={t.id} thing={t} onClick={() => move(t.id)} />
          ))}
        </ul>
        // ◂
      </section>
      <div className="tools">
        // ▸ 5
        <button onClick={() => setThings(
          [...things].sort((a, b) => a.kg - b.kg)
        )}>Сначала лёгкие</button>
        // ◂
        // ▸ 6
        <button onClick={() => setThings(things.map((t) =>
          t.kg > 5 ? { ...t, packed: false } : t
        ))}>Выложить тяжёлое</button>
        // ◂
      </div>
    </main>
  );
}
