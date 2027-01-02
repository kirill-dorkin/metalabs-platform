import { useEffect, useState } from "react";
import Button from "./Button";
import Prizes from "./Prizes";
import { startTeams } from "./teams";

export default function App() {
  const [teams, setTeams] = useState(startTeams);
  const [night, setNight] = useState(() => localStorage.getItem("night") === "yes");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", night);
    localStorage.setItem("night", night ? "yes" : "no");
  }, [night]);

  const join = (id: number) =>
    setTeams(teams.map((team) => (team.id === id ? { ...team, players: team.players + 1 } : team)));

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 dark:text-white">
      <header className="grid justify-items-start gap-4 bg-arena p-6 sm:flex sm:items-center sm:justify-between">
        <h1 className="font-display text-4xl text-spark">Кубок города</h1>
        <Button variant="quiet" onClick={() => setNight(!night)}>День / ночь</Button>
      </header>
      <ul className="mx-auto grid max-w-5xl gap-4 p-6 md:grid-cols-2 lg:grid-cols-3">
        {teams.map((team) => {
          const full = team.players >= team.max;
          return (
            <li key={team.id} className="group rounded-xl bg-white p-6 shadow-md dark:bg-slate-800">
              <h2 className="text-2xl font-bold group-hover:text-arena dark:group-hover:text-spark">{team.name}</h2>
              <p>{team.city}</p>
              <p className="mt-2 mb-4">Игроков: {team.players} из {team.max}</p>
              <Button disabled={full} onClick={() => join(team.id)}>{full ? "Мест нет" : "Вступить"}</Button>
            </li>
          );
        })}
      </ul>
      <Prizes />
    </div>
  );
}
