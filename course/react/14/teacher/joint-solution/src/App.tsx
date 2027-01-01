// React #14 · Практика урока · Кофейня — хуки, модалка, ошибки — решение
import { useCallback, useState } from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { useFetch } from "./hooks/useFetch";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useToggle } from "./hooks/useToggle";
import { Modal } from "./Modal";

type Drink = { id: number; title: string; price: number };

function Rating({ stars }: { stars: number }) {
  if (stars > 5) throw new Error("Рейтинг больше 5");
  return <p className="rating">{"★".repeat(stars)}</p>;
}

export default function App() {
  const [showInfo, toggleInfo] = useToggle();
  const [cups, setCups] = useLocalStorage("cups", 0);
  const menu = useFetch<Drink[]>("/menu.json");
  const promo = useFetch<{ text: string; until: string }>("/promo.json");
  const [order, setOrder] = useState<Drink | null>(null);
  const [stars, setStars] = useState(5);

  const close = useCallback(() => {
    setOrder(null);
    console.log("Модалка закрыта");
  }, []);

  return (
    <main>
      <h1>Кофейня</h1>
      <div className="row">
        <button className="secondary" onClick={toggleInfo}>О нас</button>
        <button className="secondary" onClick={() => setCups(cups + 1)}>+1 чашка</button>
        <button className="secondary" onClick={() => setStars(6)}>Сломать рейтинг</button>
      </div>
      {showInfo && <p className="info">Работаем с 8:00</p>}
      <p className="cups">Выпито чашек: {cups}</p>
      <p className="promo">{promo.data?.text}</p>
      {menu.status === "loading" && <p className="status">Загрузка…</p>}
      {menu.status === "error" && <p className="error">{menu.error}</p>}
      <ul className="menu">
        {menu.data?.map((d) => (
          <li key={d.id}>
            <span>{d.title} — {d.price} сом</span>
            <button onClick={() => setOrder(d)}>Заказать</button>
          </li>
        ))}
      </ul>
      <ErrorBoundary>
        <Rating stars={stars} />
      </ErrorBoundary>
      {order && (
        <Modal title={order.title} onClose={close}>
          <p>{order.price} сом</p>
        </Modal>
      )}
    </main>
  );
}
