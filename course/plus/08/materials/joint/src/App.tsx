import { clubs } from "./clubs";

export default function App() {
  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-5xl p-4">
        <header className="rounded-xl bg-blue-700 p-6 text-white">
          <h1 className="text-3xl font-bold">Кружки</h1>
          <p>Запись до 15 сентября</p>
        </header>
        <ul className="mt-4 grid gap-4">
          {clubs.map((club) => (
            <li key={club.name} className="rounded-xl border border-slate-300 p-4">
              <h2 className="text-xl font-bold text-blue-700">{club.name}</h2>
              <p>{club.days}, {club.time}</p>
              <p>{club.room}</p>
              <p className="mt-2 font-bold">Записаться</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
