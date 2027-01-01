// Кнопки дней готовы. Пока афиша загружается (busy), клик не срабатывает: ответы не перепутаются.
const DAYS = [
  { id: "friday", short: "Пт", name: "Пятница" },
  { id: "saturday", short: "Сб", name: "Суббота" },
  { id: "sunday", short: "Вс", name: "Воскресенье" },
];

type Props = { day: string; busy: boolean; onPick: (day: string) => void };

export default function Days({ day, busy, onPick }: Props) {
  return (
    <nav aria-label="День показа">
      {DAYS.map((d) => (
        <button key={d.id} aria-label={d.name} aria-pressed={d.id === day} onClick={() => { if (!busy) onPick(d.id); }}>
          {d.short}
        </button>
      ))}
    </nav>
  );
}
