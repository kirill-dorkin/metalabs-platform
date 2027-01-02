import { startTeams } from "./teams";

export default function App() {
  return (
    <div>
      <header>
        <h1>Кубок города</h1>
      </header>
      <ul>
        {startTeams.map((team) => (
          <li key={team.id}>{team.name}</li>
        ))}
      </ul>
    </div>
  );
}
