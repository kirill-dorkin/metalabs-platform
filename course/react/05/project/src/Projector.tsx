// Экран ожидания готов: круг, который крутится в начале старых фильмов.
export default function Projector() {
  return (
    <div className="screen wait">
      <i className="sweep" aria-hidden="true" />
      <p role="status">Загружаем афишу…</p>
    </div>
  );
}
