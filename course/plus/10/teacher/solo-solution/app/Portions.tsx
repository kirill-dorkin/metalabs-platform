"use client";
import { useState } from "react";
import type { Recipe } from "./data";

export default function Portions({ recipe }: { recipe: Recipe }) {
  const [count, setCount] = useState(recipe.servings);
  return (
    <>
      <p>
        <button onClick={() => setCount(Math.max(1, count - 1))} aria-label="Меньше">−</button>
        Порций: {count}
        <button onClick={() => setCount(count + 1)} aria-label="Больше">+</button>
      </p>
      <ul>
        {recipe.items.map((item) => (
          <li key={item.name}>
            {item.name}: {Math.round((item.amount / recipe.servings) * count * 10) / 10}
          </li>
        ))}
      </ul>
    </>
  );
}
