import { artist } from "./artist";
import Vinyl from "./Vinyl";

// ▸ 3
function Sound() {
  if (!artist.playing) return null;
  return (
    <span className="sound">
      <i />
      <i />
      <i />
    </span>
  );
}
// ◂

export default function App() {
  return (
    <main>
      <header>
        // ▸ 1
        <h1>{artist.name}</h1>
        <p>{artist.genre}</p>
        // ◂
      </header>
      <section className="cover">
        // ▸ 2
        <Vinyl />
        <p>{artist.playing ? "Сейчас играет" : "На паузе"}</p>
        // ◂
      </section>
      <section className="player">
        // ▸ 4
        <Sound />
        <b>{artist.song}</b>
        <Sound />
        // ◂
      </section>
      <section className="facts">
        // ▸ 5
        <p>Песен <b>{artist.songs}</b></p>
        <p>Минут музыки <b>{artist.songs * 3}</b></p>
        // ◂
      </section>
      <section className="stage">
        // ▸ 6
        {artist.onTour && (
          <div className="ticket">
            <h2>Концерт {artist.date}</h2>
            <p>Продано билетов: {artist.sold}%</p>
            <div className="bar" style={{ width: artist.sold + "%" }} />
          </div>
        )}
        // ◂
      </section>
    </main>
  );
}
