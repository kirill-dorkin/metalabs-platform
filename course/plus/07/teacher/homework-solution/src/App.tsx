import { useState } from "react";
import Delivery from "./Delivery";
import PlantCard from "./PlantCard";
import { plants } from "./plants";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main>
      <header className="flex items-center justify-between bg-emerald-800 p-6 text-white">
        <h1 className="text-3xl font-bold">Зелёный дом</h1>
        <p>В корзине: {count}</p>
      </header>
      <section className="mx-auto grid max-w-3xl grid-cols-2 gap-4 p-6">
        {plants.map((plant) => (
          <PlantCard key={plant.id} plant={plant} onAdd={() => setCount((n) => n + 1)} />
        ))}
      </section>
      <Delivery />
    </main>
  );
}
