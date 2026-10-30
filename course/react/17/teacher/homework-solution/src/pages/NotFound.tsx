// 404
import { Link } from "react-router-dom";
import { useTitle } from "../shared/hooks/useTitle";

export function NotFound() {
  useTitle("Не найдено");
  return (
    <>
      <h2>Страница не найдена</h2>
      <Link to="/">На главную</Link>
    </>
  );
}
