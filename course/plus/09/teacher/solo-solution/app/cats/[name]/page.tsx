import Link from "next/link";
import { notFound } from "next/navigation";
import { cats } from "../../data";

export default async function CatPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const index = cats.findIndex((c) => c.name === name);
  if (index === -1) notFound();
  const cat = cats[index];
  const next = cats[(index + 1) % cats.length];
  return (
    <>
      <h1>{cat.title}</h1>
      <p>Возраст: {cat.age}</p>
      <p>{cat.text}</p>
      <Link href={`/cats/${next.name}`}>Следующий: {next.title}</Link>
    </>
  );
}
