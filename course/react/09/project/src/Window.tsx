// Окна готовы: светлое можно нажать, в тёмном уже спят
import type { Person } from "./people";

export function LightWindow({ person, onClick }: { person: Person; onClick: () => void }) {
  return (
    <button className="window light" onClick={onClick} aria-label={person.name + " " + person.busy + ". Уложить спать"}>
      <span className="icon">{person.icon}</span>
      <b>{person.name}</b>
      <span>{person.busy}</span>
    </button>
  );
}

export function DarkWindow({ person }: { person: Person }) {
  return (
    <div className="window dark">
      <span className="zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
      <b>{person.name}</b>
      <span>видит сны</span>
    </div>
  );
}
