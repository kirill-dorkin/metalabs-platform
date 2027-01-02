import { notFound } from "next/navigation";
import { API, type Scooter } from "../../data";

type Props = { params: Promise<{ id: string }> };

export default async function ScooterPage({ params }: Props) {
  const { id } = await params;
  const answer = await fetch(`${API}/scooters/${id}`, { cache: "no-store" });
  if (answer.status === 404) notFound();
  const scooter: Scooter = await answer.json();
  return (
    <>
      <h1>{scooter.place}</h1>
      <p>Самокат № {scooter.id}</p>
      <p>Заряд: {scooter.battery}%</p>
    </>
  );
}
