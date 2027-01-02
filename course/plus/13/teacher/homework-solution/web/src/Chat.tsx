import { FormEvent, useEffect, useState } from "react";
import { socket } from "./socket";
import { type Answer, type Message, ROOMS } from "./types";

export default function Chat({ token }: { token: string }) {
  const [me, setMe] = useState("");
  const [online, setOnline] = useState(true);
  const [room, setRoom] = useState("");
  const [people, setPeople] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    const add = (message: Message) => setMessages((prev) => [...prev, message]);
    socket.on("connect", up);
    socket.on("disconnect", down);
    socket.on("me", setMe);
    socket.on("people", setPeople);
    socket.on("message", add);
    socket.auth = { token };
    socket.connect();
    return () => {
      socket.off("connect", up);
      socket.off("disconnect", down);
      socket.off("me", setMe);
      socket.off("people", setPeople);
      socket.off("message", add);
      socket.disconnect();
    };
  }, [token]);

  // выбрали комнату или связь вернулась: сервер должен узнать комнату
  useEffect(() => {
    if (!room || !online) return;
    socket.emit("room:join", room, (answer: Answer) => setMessages(answer.history ?? []));
  }, [room, online]);

  function submit(e: FormEvent) {
    e.preventDefault();
    socket.emit("message:send", text, (answer: Answer) => {
      setError(answer.error ?? "");
      if (answer.ok) setText("");
    });
  }

  return (
    <>
      {!online && <p className="offline">Связь пропала, подключаемся…</p>}
      <p>Вы: {me}</p>
      <div className="row">
        {ROOMS.map((r) => <button key={r} className={r === room ? "on" : ""} onClick={() => setRoom(r)}>{r}</button>)}
      </div>
      {room && (
        <>
          <p className="people">Здесь: {people.join(", ")}</p>
          <ul className="messages">{messages.map((m) => <li key={m.id}>{m.from}: {m.text}</li>)}</ul>
          <form onSubmit={submit}>
            <input value={text} onChange={(e) => { setText(e.target.value); socket.emit("typing"); }} placeholder="Сообщение" aria-label="Сообщение" />
            <button disabled={!online}>Отправить</button>
          </form>
          {error && <p className="error">{error}</p>}
          <Typing />
        </>
      )}
    </>
  );
}

// ── БОНУС: печатает, со своей подпиской ──
function Typing() {
  const [name, setName] = useState("");

  useEffect(() => {
    socket.on("typing", setName);
    return () => {
      socket.off("typing", setName);
    };
  }, []);

  useEffect(() => {
    if (!name) return;
    const timer = setTimeout(() => setName(""), 2000);
    return () => clearTimeout(timer);
  }, [name]);

  return name ? <p>{name} печатает…</p> : null;
}
