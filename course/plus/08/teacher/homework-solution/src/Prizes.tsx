// БОНУС · ПРИЗЫ
const prizes = ["1 место: 30 000 сом", "2 место: 20 000 сом", "3 место: 10 000 сом"];

export default function Prizes() {
  return (
    <section className="mx-auto grid max-w-5xl gap-4 p-6 sm:grid-cols-3">
      {prizes.map((prize) => (
        <p key={prize} className="rounded-xl bg-spark p-4 font-bold text-black">{prize}</p>
      ))}
    </section>
  );
}
