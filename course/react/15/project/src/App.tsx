import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchGame, fetchGames } from "./api";
import Cartridge from "./Cartridge";
import Console from "./Console";
import Game from "./Game";
import { Dust, Noise, Off } from "./screens";

type ShelfProps = { id: string; onPick: (id: string) => void };

function Shelf({ id, onPick }: ShelfProps) {
  // ▸ 1
  const games = useQuery({
    queryKey: ["games"],
    queryFn: fetchGames,
  });
  if (games.data) {
    return (
      <ul className="shelf">
        {games.data.map((g) => (
          <Cartridge key={g.id} game={g} on={g.id === id} onPick={onPick} />
        ))}
      </ul>
    );
  }
  // ◂
  return <p className="shelf empty">Здесь будут картриджи</p>;
}

// ▸ 2
function useGame(id: string) {
  return useQuery({
    queryKey: ["game", id],
    queryFn: () => fetchGame(id),
    staleTime: 60_000,
  });
}
// ◂

function Screen({ id }: { id: string }) {
  // ▸ 3
  const game = useGame(id);
  if (game.isPending) return <Noise />;
  if (game.data) return <Game game={game.data} />;
  // ◂
  // ▸ 4
  if (game.isError) {
    const text = game.error.message;
    return <Dust text={text} onBlow={() => game.refetch()} />;
  }
  // ◂
  return <Off />;
}

function Players({ id }: { id: string }) {
  // ▸ 5
  const { data, isFetching, refetch } = useGame(id);
  if (data) {
    return (
      <div className="players">
        <p>Сейчас играют: {data.players}</p>
        <button onClick={() => refetch()}>
          {isFetching ? "Считаем..." : "Обновить"}
        </button>
      </div>
    );
  }
  // ◂
  return <div className="players" />;
}

export default function App() {
  const [id, setId] = useState("horse");

  return (
    <main>
      <h1>Тулпар-8</h1>
      <Console>
        <Screen id={id} />
        <Players id={id} />
      </Console>
      <Shelf id={id} onPick={setId} />
    </main>
  );
}
