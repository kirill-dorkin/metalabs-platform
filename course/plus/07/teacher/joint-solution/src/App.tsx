import { cities } from "./cities";

export default function App() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-bold">Погода сегодня</h1>
      <p className="text-slate-500">Кыргызстан, 14 мая</p>
      <ul className="mt-6 grid grid-cols-2 gap-4">
        {cities.map((city) => (
          <li key={city.name} className="flex items-center justify-between rounded-xl bg-sky-100 p-4">
            <div>
              <h2 className="font-bold">{city.name}</h2>
              <p>{city.sky}</p>
            </div>
            <b className="text-3xl">{city.temp}°</b>
          </li>
        ))}
      </ul>
      <button className="mt-6 rounded-xl bg-sky-700 px-6 py-3 font-bold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">
        Обновить
      </button>
    </main>
  );
}
