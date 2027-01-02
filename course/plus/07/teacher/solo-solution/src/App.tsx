import BuyButton from "./BuyButton";
import { plans } from "./plans";

export default function App() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-center text-3xl font-bold">Абонементы на месяц</h1>
      <section className="mt-6 grid gap-4">
        {plans.map((plan) => (
          <article
            key={plan.name}
            className={`rounded-2xl border p-6 ${plan.best ? "bg-slate-900 text-white" : "bg-white"}`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg">{plan.name}</h2>
              <p className="text-2xl font-bold">{plan.price} сом</p>
            </div>
            <ul className="mt-4">
              {plan.perks.map((perk) => (
                <li key={perk}>{perk}</li>
              ))}
            </ul>
            <BuyButton />
          </article>
        ))}
      </section>
    </main>
  );
}
