import { createSelector } from "@reduxjs/toolkit";
import Cat from "./Cat";
import { cats } from "./cats";
import { useAppDispatch, useAppSelector } from "./hooks";
import Podium from "./Podium";
import { finished, liked, selectLikes, selectTotal } from "./voteSlice";

function LikeButton({ id }: { id: string }) {
  // ▸ 2
  const likes = useAppSelector((s) => s.vote.likes[id]);
  const open = useAppSelector((s) => s.vote.open);
  const dispatch = useAppDispatch();
  if (open) {
    return (
      <button onClick={() => dispatch(liked(id))}>Нравится {likes}</button>
    );
  }
  // ◂
  return <p className="closed">Голосование закрыто</p>;
}

function Total() {
  // ▸ 3
  const total = useAppSelector(selectTotal);
  if (total > 0) {
    return <p className="total">Всего лайков: {total}</p>;
  }
  // ◂
  return <p className="total">Лайков пока нет</p>;
}

// ▸ 4
const selectTop = createSelector([selectLikes], (likes) =>
  cats
    .filter((cat) => likes[cat.id] > 0)
    .sort((a, b) => likes[b.id] - likes[a.id])
    .slice(0, 3)
);
// ◂

function Leaders() {
  // ▸ 5
  const top = useAppSelector(selectTop);
  if (top.length > 0) {
    return <Podium top={top} />;
  }
  // ◂
  return <Podium top={[]} />;
}

function Finish() {
  // ▸ 6
  const open = useAppSelector((s) => s.vote.open);
  const total = useAppSelector(selectTotal);
  const dispatch = useAppDispatch();
  if (open && total > 0) {
    return (
      <button onClick={() => dispatch(finished())}>Подвести итоги</button>
    );
  }
  // ◂
  return <p>Побеждает кот, у которого больше лайков</p>;
}

// Кнопки, счётчик и пьедестал ничего не передают друг другу: все берут данные из стора
export default function App() {
  return (
    <main>
      <header>
        <h1>Кот недели</h1>
        <Total />
      </header>
      <section className="stage">
        <Leaders />
        <div className="finish"><Finish /></div>
      </section>
      <ul className="cats">
        {cats.map((cat) => (
          <li key={cat.id} style={{ background: cat.back }}>
            <Cat cat={cat} />
            <h2>{cat.name}</h2>
            <p>{cat.about}</p>
            <LikeButton id={cat.id} />
          </li>
        ))}
      </ul>
    </main>
  );
}
