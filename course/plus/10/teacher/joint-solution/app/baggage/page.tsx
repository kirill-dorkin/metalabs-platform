import { API } from "../data";

export default async function Baggage() {
  const answer = await fetch(`${API}/baggage`, { next: { revalidate: 10 } });
  const rules = await answer.json();
  return (
    <>
      <h1>Багаж</h1>
      <p>Багаж до {rules.free} кг, ручная кладь до {rules.hand} кг</p>
      <p>Проверено в {rules.checked}</p>
    </>
  );
}
