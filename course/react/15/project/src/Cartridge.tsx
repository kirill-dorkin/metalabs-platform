// Картридж на полке. Рисунок собран из букв: цвет каждой буквы лежит в paint
import type { Cover } from "./api";

type Props = { game: Cover; on: boolean; onPick: (id: string) => void };

export default function Cartridge({ game, on, onPick }: Props) {
  return (
    <li>
      <button className={on ? "cartridge on" : "cartridge"} aria-pressed={on} onClick={() => onPick(game.id)}>
        <span className="label" style={{ background: game.color }}>
          <svg viewBox={`0 0 ${game.icon[0].length} ${game.icon.length}`} shapeRendering="crispEdges" aria-hidden="true">
            {game.icon.flatMap((row, y) =>
              [...row].map((c, x) => c !== "." && <rect key={x + "-" + y} x={x} y={y} width="1.02" height="1.02" fill={game.paint[c]} />)
            )}
          </svg>
        </span>
        <span className="name">{game.title}</span>
      </button>
    </li>
  );
}
