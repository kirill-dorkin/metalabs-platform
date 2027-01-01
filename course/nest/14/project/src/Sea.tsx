// Карта готова: рисует то, что прислал сервер, и сообщает, какую клетку нажали
import type { SeaMap } from "./types";

const COLUMNS = ["А", "Б", "В", "Г", "Д", "Е"];
const ROWS = [1, 2, 3, 4, 5, 6];
const NAMES = { miss: "мимо", hit: "попадание", sunk: "корабль потоплен" };

const MARKS = {
  miss: <circle cx="20" cy="20" r="6" />,
  hit: <path d="M10 10 30 30M30 10 10 30" />,
  sunk: <path d="M5 23h30l-5 9H11zM13 21v-7h10v7M17 14V7h4v7" />,
};

export function Sea({ map, cell, pick }: { map: SeaMap; cell: string; pick: (cell: string) => void }) {
  return (
    <div className="sea">
      <i />
      {COLUMNS.map((c) => <b key={c}>{c}</b>)}
      {ROWS.map((row) => [
        <b key={row}>{row}</b>,
        ...COLUMNS.map((c) => {
          const id = c + row, mark = map.cells[id];
          return (
            <button key={id} className={mark} aria-pressed={id === cell} aria-label={mark ? id + ", " + NAMES[mark] : id} onClick={() => pick(id)}>
              {mark && <svg viewBox="0 0 40 40" aria-hidden="true">{MARKS[mark]}</svg>}
            </button>
          );
        }),
      ])}
    </div>
  );
}

// Пока карты нет: туман
export function Fog() {
  return (
    <section className="fog">
      <svg viewBox="0 0 120 56" aria-hidden="true">
        <path d="M14 14h58M84 14h22M4 28h30M46 28h66M18 42h44M74 42h26" />
      </svg>
      <p>На озере туман</p>
      <p>Карты нет: сервер её ещё не прислал</p>
    </section>
  );
}
