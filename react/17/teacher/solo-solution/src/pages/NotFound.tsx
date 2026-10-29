// 404
import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <>
      <h2>Страница не найдена</h2>
      <Link to="/">На главную</Link>
    </>
  );
}
