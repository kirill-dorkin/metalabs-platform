// Список команд готов. Последняя строка всегда свободна
import { iconOf, type Team } from "./start";

export default function Teams({ teams }: { teams: Team[] }) {
  return (
    <div className="teams">
      <h2>В турнире: {teams.length}</h2>
      <ol>
        {teams.map((team, i) => (
          <li key={i}>
            <span className="icon" aria-hidden="true">{iconOf(team.game)}</span>
            <b>{team.name}</b>
            {team.live && <i className="live">В эфире</i>}
            <small>{team.size} чел.</small>
          </li>
        ))}
        <li className="free">Свободное место</li>
      </ol>
    </div>
  );
}
