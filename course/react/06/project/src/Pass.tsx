// Пропуск команды готов: он показывает то, что получил через props
import { iconOf, type Team } from "./start";

export default function Pass({ name, game, size, live }: Team) {
  const people = Math.max(0, Math.floor(size));

  return (
    <div className="pass" data-game={game}>
      <div className="pass-top">
        <span>Пропуск</span>
        {live && <b className="live">В эфире</b>}
      </div>
      <span className="pass-icon" aria-hidden="true">{iconOf(game)}</span>
      <div className="pass-info">
        <p className="pass-name">{name || <i>Ваша команда</i>}</p>
        <p className="pass-game">{game}</p>
        <p className="pass-people" aria-label={"Игроков: " + people}>
          {[..."🧑👩🧒👱👧"].slice(0, people).map((face) => <span key={face}>{face}</span>)}
          {people > 5 && <b>+{people - 5}</b>}
        </p>
      </div>
    </div>
  );
}
