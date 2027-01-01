import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { request } from "./api";
import Journal from "./Journal";
import { Fog, Sea } from "./Sea";
import type { Orders, SeaMap } from "./types";

// Кнопка «Огонь»: появляется, когда на карте выбрали клетку
function Fire({ lake, cell, say, refresh }: Orders & { cell: string }) {
  // ▸ 2
  const shot = useMutation({
    mutationFn: () => request("POST", "/shots", { lake, cell }),
    onSuccess: () => {
      say("Выстрел принят");
      refresh();
    },
    onError: (e) => say(e.message),
  });
  if (cell) {
    return <button onClick={() => shot.mutate()}>Огонь по {cell}</button>;
  }
  // ◂
  return <p className="hint">Нажмите клетку на карте, чтобы навести пушку</p>;
}

// Кнопка «Начать заново»: видна, пока на карте есть выстрелы
function NewGame({ lake, shots, say, refresh }: Orders & { shots: number }) {
  // ▸ 6
  const clear = useMutation({
    mutationFn: () => request("DELETE", "/shots/" + lake),
    onSuccess: () => {
      say("Новая игра");
      refresh();
    },
  });
  if (shots > 0) {
    return <button onClick={() => clear.mutate()}>Начать заново</button>;
  }
  // ◂
  return null;
}

function Board({ lake, map }: { lake: string; map: SeaMap }) {
  const queryClient = useQueryClient();
  const [cell, setCell] = useState("");
  const [text, say] = useState("Где корабли, знает только сервер");

  // сервер принял приказ: карта на странице устарела
  function refresh() {
    // ▸ 4
    queryClient.invalidateQueries({ queryKey: ["map"] });
    // ◂
  }

  const won = map.left === 0;
  return (
    <section className="board">
      <Sea map={map} cell={cell} pick={setCell} />
      <div className="panel">
        <p className="count"><b>{map.left}</b> осталось кораблей</p>
        <p className="count"><b>{map.shots}</b> сделано выстрелов</p>
        <p className={won ? "say won" : "say"} role="status">
          {won ? "Победа! Озеро ваше" : text}
        </p>
        <div className="orders">
          <Fire lake={lake} cell={cell} say={say} refresh={refresh} />
          <NewGame lake={lake} shots={map.shots} say={say} refresh={refresh} />
        </div>
      </div>
    </section>
  );
}

function Battle({ lake }: { lake: string }) {
  // ▸ 1
  const map = useQuery({
    queryKey: ["map", lake],
    queryFn: () => request<SeaMap>("GET", "/maps/" + lake),
  });
  if (map.data) {
    return <Board lake={lake} map={map.data} />;
  }
  // ◂
  return <Fog />;
}

const LAKES = [
  { id: "issyk-kul", name: "Иссык-Куль" },
  { id: "son-kul", name: "Сон-Куль" },
];

export default function App() {
  const [lake, setLake] = useState("issyk-kul");
  return (
    <main>
      <h1>Морской бой</h1>
      <nav aria-label="Озеро">
        {LAKES.map((l) => (
          <button key={l.id} aria-pressed={l.id === lake} onClick={() => setLake(l.id)}>
            {l.name}
          </button>
        ))}
      </nav>
      <Battle key={lake} lake={lake} />
      <Journal />
    </main>
  );
}
