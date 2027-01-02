import { API } from "./data";
import ScooterList from "./ScooterList";

export default async function Home() {
  const answer = await fetch(`${API}/scooters`, { cache: "no-store" });
  const scooters = await answer.json();
  return (
    <>
      <h1>Самокаты рядом</h1>
      <ScooterList scooters={scooters} />
    </>
  );
}
