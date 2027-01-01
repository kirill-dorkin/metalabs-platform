// Кухня готова: рисует всех, кто есть в массиве people
type Props = { people: string[] };

const icons: Record<string, string> = { повар: "👨‍🍳", тандыр: "🔥", доставка: "🛵" };

export default function Team({ people }: Props) {
  return (
    <p className="team" aria-label={"На кухне: " + people.length}>
      {people.length === 0 && "На кухне пока только вы"}
      {people.map((name, i) => (
        <span key={i}>{icons[name]}</span>
      ))}
    </p>
  );
}
