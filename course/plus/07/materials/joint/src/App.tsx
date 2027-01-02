import { cities } from "./cities";

export default function App() {
  return (
    <main>
      <h1>Погода сегодня</h1>
      <p>Кыргызстан, 14 мая</p>
      <ul>
        {cities.map((city) => (
          <li key={city.name}>
            <div>
              <h2>{city.name}</h2>
              <p>{city.sky}</p>
            </div>
            <b>{city.temp}°</b>
          </li>
        ))}
      </ul>
      <button>Обновить</button>
    </main>
  );
}
