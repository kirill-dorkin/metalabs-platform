// Карточка вещи готова: рисует значок, название и вес
import type { Thing } from "./things";

type Props = { thing: Thing; onClick: () => void };

export default function Card({ thing, onClick }: Props) {
  return (
    <li>
      <button onClick={onClick}>
        <i>{thing.icon}</i>
        <b>{thing.title}</b>
        <span>{thing.kg} кг</span>
      </button>
    </li>
  );
}
