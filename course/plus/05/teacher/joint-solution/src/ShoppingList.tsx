import { useState, type FormEvent } from "react";

export function ShoppingList() {
  const [items, setItems] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");

  function add(event: FormEvent) {
    event.preventDefault();
    if (text.trim() === "") return;
    setItems([...items, text]);
    setText("");
  }

  async function takeFromFriend() {
    setStatus("Загрузка...");
    try {
      const res = await fetch("/friend.json");
      if (!res.ok) throw new Error("Ошибка сервера");
      const list: string[] = await res.json();
      setItems([...items, ...list]);
      setStatus("");
    } catch {
      setStatus("Не получилось, попробуйте позже");
    }
  }

  return (
    <main>
      <h1>Список покупок</h1>
      <form onSubmit={add}>
        <label>
          Что купить
          <input value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <button>Добавить</button>
      </form>
      {items.length === 0 && <p>Пока пусто</p>}
      <ul>
        {items.map((item, i) => (
          <li key={i}>
            {item} <button onClick={() => setItems(items.filter((_, n) => n !== i))}>Купили</button>
          </li>
        ))}
      </ul>
      <button onClick={takeFromFriend}>Взять список друга</button>
      {status && <p role="status">{status}</p>}
    </main>
  );
}
