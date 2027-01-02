import { readWishes } from "./store";
import WishForm from "./WishForm";

export default async function Book() {
  const wishes = await readWishes();
  return (
    <main>
      <h1>Книга желаний</h1>
      <WishForm />
      <ul>
        {wishes.map((wish) => (
          <li key={wish.id}>{wish.text}</li>
        ))}
      </ul>
    </main>
  );
}
