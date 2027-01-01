import { useEffect, useState } from "react";
import Console from "./Console";
import { useAppDispatch, useAppSelector } from "./hooks";
import * as news from "./newsSlice";
import Signal from "./Signal";
import Story from "./Story";

function Feed() {
  // ▸ 4
  const items = useAppSelector((s) => s.news.items);
  if (items.length > 0) {
    return (
      <ul className="feed">
        {items.map((item) => (
          <Story key={item.id} item={item} />
        ))}
      </ul>
    );
  }
  // ◂
  return <Signal />;
}

function More() {
  const { page, status } = useAppSelector((s) => s.news);
  const [label, setLabel] = useState("Ещё новости");
  const dispatch = useAppDispatch();
  // ▸ 5
  async function more() {
    try {
      const list = await dispatch(news.fetchNews(page + 1)).unwrap();
      setLabel("Пришло новостей: " + list.length + ". Ещё?");
    } catch {
      setLabel("Связь пропала. Повторить?");
    }
  }
  if (page > 0) {
    return (
      <button onClick={more} disabled={status === "loading"}>{label}</button>
    );
  }
  // ◂
  return null;
}

export default function App() {
  const dispatch = useAppDispatch();
  // ▸ 2
  useEffect(() => {
    dispatch(news.fetchNews(1));
  }, [dispatch]);
  // ◂

  return (
    <main>
      <header>
        <h1>Вечерний Марс</h1>
        <p>Газета первой колонии. На Землю доходит по радио</p>
      </header>
      <Console />
      <Feed />
      <More />
    </main>
  );
}
