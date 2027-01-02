import { plans } from "./plans";

export default function App() {
  return (
    <main>
      <h1>Абонементы на месяц</h1>
      <section>
        {plans.map((plan) => (
          <article key={plan.name}>
            <h2>{plan.name}</h2>
            <p>{plan.price} сом</p>
            <ul>
              {plan.perks.map((perk) => (
                <li key={perk}>{perk}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </main>
  );
}
