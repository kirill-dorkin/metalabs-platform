import { API, type Tariff } from "../data";
import Price from "./Price";

export default async function TariffPage() {
  const answer = await fetch(`${API}/tariff`, { next: { revalidate: 15 } });
  const tariff: Tariff = await answer.json();
  return (
    <>
      <h1>Цены</h1>
      <p>Старт {tariff.start} сом, минута {tariff.minute} сом</p>
      <Price start={tariff.start} minute={tariff.minute} />
      <p>Цены на {tariff.updated}</p>
    </>
  );
}
