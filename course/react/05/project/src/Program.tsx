// Экран и список сеансов готовы. now растёт без остановки, остаток от деления возвращает показ к первому фильму.
import Scene from "./Scene";

export type Film = { id: number; time: string; title: string; genre: string; price: number; scene: string };
type Props = { films: Film[]; now: number; onPick: (index: number) => void };

export default function Program({ films, now, onPick }: Props) {
  const index = now % films.length;
  const film = films[index];
  if (!film) return <p className="empty">В этот день кино нет</p>;
  return (
    <>
      <div className="screen" key={film.id}>
        <Scene name={film.scene} />
      </div>
      <ul>
        {films.map((f, i) => (
          <li key={f.id}>
            <button aria-pressed={i === index} onClick={() => onPick(i)}>
              <time>{f.time}</time>
              <b>{f.title}</b>
              <small>{f.genre}, {f.price} сом</small>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
