import type { Metadata } from "next";
import Link from "next/link";
import { pizzas } from "../data";

export const metadata: Metadata = { title: "Меню" };

export default function Menu() {
  return (
    <>
      <h1>Меню</h1>
      <ul className="menu">
        {pizzas.map((pizza) => (
          <li key={pizza.id}>
            <Link href={`/menu/${pizza.id}`}>{pizza.title}</Link>
            <span>{pizza.price} сом</span>
          </li>
        ))}
      </ul>
    </>
  );
}
