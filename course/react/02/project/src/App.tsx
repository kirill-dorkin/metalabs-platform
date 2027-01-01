import Post from "./Post";
import { notify } from "./notify";

export default function App() {
  const handleLike = (author: string) => {
    // ▸ 6
    notify(author + ": +1 лайк");
    // ◂
  };

  return (
    <main>
      <h1>Лента друзей</h1>
      // ▸ 7
      <Post author="Вы" photo="city" onLike={handleLike}>
        Мой первый пост на React! Вечер, Бишкек, огни.
      </Post>
      // ◂
      <Post author="Айжан" photo="lake" time="2 часа назад" onLike={handleLike}>
        Встретили рассвет на Иссык-Куле. Вода уже тёплая!
      </Post>
      <Post author="Бекзат" photo="yurt" time="вчера" onLike={handleLike}>
        Ночь на Сон-Куле. Столько звёзд я ещё не видел.
      </Post>
    </main>
  );
}
