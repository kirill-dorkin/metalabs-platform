import { clubs } from "./clubs";

export default function App() {
  return (
    <div className="min-h-screen dark:bg-slate-950 dark:text-white">
      <main className="mx-auto max-w-5xl p-4">
        <header className="rounded-xl bg-brand p-6 text-white sm:flex sm:items-center sm:justify-between">
          <h1 className="text-3xl font-bold">Кружки</h1>
          <p>Запись до 15 сентября</p>
          <button
            onClick={() => document.documentElement.classList.toggle("dark")}
            className="mt-4 rounded-xl bg-white px-4 py-2 text-black sm:mt-0"
          >
            День / ночь
          </button>
        </header>
        <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {clubs.map((club) => (
            <li
              key={club.name}
              className="group rounded-xl border border-slate-300 p-4 dark:border-slate-700 dark:bg-slate-900"
            >
              <h2 className="text-xl font-bold text-brand dark:text-amber-300">{club.name}</h2>
              <p>{club.days}, {club.time}</p>
              <p>{club.room}</p>
              <p className="mt-2 font-bold group-hover:underline">Записаться</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
