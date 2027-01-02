// БОНУС · ДОСТАВКА
const facts = ["Привезём за день", "Бишкек и Ош", "Оплата на месте"];

export default function Delivery() {
  return (
    <section className="grid grid-cols-3 gap-4 bg-amber-100 p-6 text-center">
      {facts.map((fact) => (
        <p key={fact}>{fact}</p>
      ))}
    </section>
  );
}
