// Готовый файл: экран входа. Нажали на имя: показываем чат с токеном этого человека.
// Сам чат пишите в Chat.tsx по ТЗ в TASK.ts (в корне проекта), шаги 5, 6 и 7
import { useState } from "react";
import Chat from "./Chat";
import { MEMBERS } from "./types";

export default function App() {
  const [token, setToken] = useState("");

  return (
    <main>
      <h1>Клуб по интересам</h1>
      {token ? <Chat token={token} /> : (
        <div className="row">
          {MEMBERS.map((m) => <button key={m.token} onClick={() => setToken(m.token)}>{m.name}</button>)}
        </div>
      )}
    </main>
  );
}
