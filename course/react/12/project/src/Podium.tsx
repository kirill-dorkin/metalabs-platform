// Пьедестал готов: рисует до трёх котов. Когда голосование закрыто, победитель получает корону
import Cat from "./Cat";
import type { CatInfo } from "./cats";
import { useAppSelector } from "./hooks";

const confetti = Array.from({ length: 24 }, (_, i) => i);

export default function Podium({ top }: { top: CatInfo[] }) {
  const open = useAppSelector((s) => s.vote.open);
  const winner = open ? undefined : top[0];

  return (
    <div className={winner ? "podium won" : "podium"}>
      {winner && confetti.map((i) => <i key={i} style={{ left: (i * 37) % 100 + "%", top: 20 + (i * 23) % 60 + "%", animationDelay: (i % 8) * 0.06 + "s" }} />)}
      <h2>{winner ? "Победил кот " + winner.name : top.length > 0 ? "Впереди " + top[0].name : "Пьедестал ждёт котов"}</h2>
      {[1, 0, 2].map((place) => (
        <div key={place} className={"place place-" + (place + 1)}>
          {top[place] && <Cat cat={top[place]} crown={winner === top[place]} />}
          <b>{place + 1}</b>
        </div>
      ))}
    </div>
  );
}
