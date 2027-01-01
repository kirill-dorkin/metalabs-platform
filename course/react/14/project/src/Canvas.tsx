// Картина в окне: здесь она живая (alive), поэтому стоит в ловушке ошибок.
// key новый у каждой картины: ловушка забывает про ту, что сломалась
import Art from "./Art";
import type { Item } from "./art-list";
import Trap from "./Trap";

export default function Canvas({ item }: { item: Item }) {
  return (
    <figure>
      <Trap key={item.name}>
        <Art name={item.name} alive />
      </Trap>
      <figcaption>
        <h2>{item.title}</h2>
        <p>{item.text}</p>
      </figcaption>
    </figure>
  );
}
