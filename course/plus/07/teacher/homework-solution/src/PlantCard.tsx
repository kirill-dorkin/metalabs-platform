import type { Plant } from "./plants";

type PlantCardProps = { plant: Plant; onAdd: () => void };

export default function PlantCard({ plant, onAdd }: PlantCardProps) {
  const color = plant.inStock ? "bg-white" : "bg-slate-200";

  return (
    <article className={`rounded-xl p-4 shadow-md ${color}`}>
      <p className="text-6xl">{plant.icon}</p>
      <h2 className="mt-4 text-xl font-bold">{plant.name}</h2>
      <p>{plant.price} сом</p>
      {plant.inStock ? (
        <button
          onClick={onAdd}
          className="mt-4 w-full rounded-xl bg-emerald-700 p-3 text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          В корзину
        </button>
      ) : (
        <p className="mt-4 p-3 text-center text-slate-600">Ждём в пятницу</p>
      )}
    </article>
  );
}
