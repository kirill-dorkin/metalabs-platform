// Карта гостя и две кнопки: «Магнит» стирает ключ, «Сдать карту» это выход
import { Link } from "react-router-dom";
import { HOTEL } from "./hotel";
import { savePass } from "./pass";
import { useSession } from "./session";

export default function Wallet() {
  const { pass, checkOut } = useSession();
  const broken = pass?.key === "K-????";
  return (
    <section className="wallet">
      {pass ? (
        <div className={broken ? "card broken" : "card"}>
          <span>Отель {HOTEL}</span>
          <b>{pass.name}</b>
          <span className="key">ключ <em>{pass.key}</em></span>
        </div>
      ) : (
        <Link className="card none" to="/desk">Карты нет<b>Взять на стойке</b></Link>
      )}
      <div className="tools">
        <button disabled={!pass || broken} onClick={() => pass && savePass({ ...pass, key: "K-????" })}>Магнит</button>
        <button disabled={!pass} onClick={checkOut}>Сдать карту</button>
      </div>
    </section>
  );
}
