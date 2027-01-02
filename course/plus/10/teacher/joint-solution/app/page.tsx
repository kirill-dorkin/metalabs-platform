import { API } from "./data";
import Flights from "./Flights";

export default async function Board() {
  const answer = await fetch(`${API}/flights`, { cache: "no-store" });
  const { flights } = await answer.json();
  return (
    <>
      <h1>Вылеты</h1>
      <Flights flights={flights} />
    </>
  );
}
