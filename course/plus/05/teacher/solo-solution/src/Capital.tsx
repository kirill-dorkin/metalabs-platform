import { useState } from "react";

const cities = ["Ош", "Бишкек", "Токмок"];
const right = "Бишкек";

export function Capital() {
  const [answer, setAnswer] = useState("");

  return (
    <main>
      <h1>Столица Кыргызстана?</h1>
      {cities.map((city) => (
        <button key={city} disabled={answer !== ""} onClick={() => setAnswer(city)}>
          {city}
        </button>
      ))}
      {answer === right && <p role="status">Верно!</p>}
      {answer !== "" && answer !== right && <p role="status">Нет, это {right}</p>}
      {answer !== "" && <button onClick={() => setAnswer("")}>Ещё раз</button>}
    </main>
  );
}
