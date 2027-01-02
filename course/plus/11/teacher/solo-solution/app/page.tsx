import { vote } from "./actions";
import Share from "./Share";
import { readVotes } from "./store";

export default async function Poll() {
  const votes = await readVotes();
  const total = votes.pizza + votes.burger;
  const dishes = [
    { id: "pizza", title: "Пицца", count: votes.pizza },
    { id: "burger", title: "Бургер", count: votes.burger },
  ];
  return (
    <>
      <h1>{process.env.NEXT_PUBLIC_TITLE ?? "Пицца или бургер?"}</h1>
      <p>Всего голосов: {total}</p>
      {dishes.map((dish) => {
        const percent = Math.round((dish.count / total) * 100);
        return (
          <form key={dish.id} action={vote}>
            <input type="hidden" name="dish" value={dish.id} />
            <h2>{dish.title}: {dish.count} ({percent}%)</h2>
            <div className="bar" style={{ width: `${percent}%` }} />
            <button>Голосую</button>
          </form>
        );
      })}
      <p><Share /></p>
    </>
  );
}
