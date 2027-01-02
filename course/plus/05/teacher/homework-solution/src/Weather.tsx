import { useState, type FormEvent } from "react";

export function Weather() {
  const [city, setCity] = useState(localStorage.getItem("city") ?? "");
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  async function show(event: FormEvent) {
    event.preventDefault();
    setError("");
    setText("Загрузка...");
    try {
      const res = await fetch(`/api/weather?city=${city}`);
      if (res.status === 404) throw new Error("Город не найден");
      if (!res.ok) throw new Error("Сервер не отвечает");
      const data: { temp: number } = await res.json();
      setText(`${city}: ${data.temp}°`);
      localStorage.setItem("city", city);
    } catch (err) {
      setText("");
      // fetch без связи бросает TypeError
      setError(err instanceof TypeError ? "Нет связи с сервером" : (err as Error).message);
    }
  }

  return (
    <main>
      <h1>Погода</h1>
      <form onSubmit={show}>
        <label>
          Город
          <input value={city} onChange={(event) => setCity(event.target.value)} />
        </label>
        <button disabled={city.trim() === ""}>Показать</button>
      </form>
      {text && <p role="status">{text}</p>}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
