import Link from "next/link";
import { notFound } from "next/navigation";
import { pizzas } from "../../data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const pizza = pizzas.find((p) => p.id === id);
  return pizza ? { title: `${pizza.title}, ${pizza.price} сом` } : {};
}

export default async function PizzaPage({ params }: Props) {
  const { id } = await params;
  const pizza = pizzas.find((p) => p.id === id);
  if (!pizza) notFound();
  const similar = pizzas.filter((p) => p.spicy === pizza.spicy && p.id !== pizza.id);
  return (
    <>
      <h1>{pizza.title}</h1>
      <p>{pizza.about}</p>
      <p className="price">{pizza.price} сом</p>
      <h2>Попробуйте ещё</h2>
      <ul>
        {similar.map((p) => (
          <li key={p.id}>
            <Link href={`/menu/${p.id}`}>{p.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
