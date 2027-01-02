import { useState } from "react";

export function RedButton() {
  const [count, setCount] = useState(0);
  const [boss, setBoss] = useState("");

  async function callBoss() {
    setBoss("Начальник идёт...");
    try {
      const res = await fetch("/boss.json");
      if (!res.ok) throw new Error("Ошибка сервера");
      const data = await res.json();
      setBoss(data.text);
    } catch {
      setBoss("Начальник на обеде");
    }
  }

  return (
    <main>
      <button className="red" disabled={count >= 3} onClick={() => setCount(count + 1)}>
        {count >= 3 ? "Я обиделась" : "Не нажимать"}
      </button>
      {count > 0 && <p role="alert">Просили же! Нажали: {count}</p>}
      <button onClick={callBoss}>Позвать начальника</button>
      {boss && <p>{boss}</p>}
    </main>
  );
}
