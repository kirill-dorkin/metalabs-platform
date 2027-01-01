// Карточка новости готова
import Art from "./Art";
import type { News } from "./newsSlice";

export default function Story({ item }: { item: News }) {
  return (
    <li>
      <Art name={item.art} />
      <h2>{item.title}</h2>
      <p>{item.text}</p>
      <time>{item.time}</time>
    </li>
  );
}
