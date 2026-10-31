import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="not-found">
      <h1 className="page-title">Такой страницы нет</h1>
      <p className="muted">Возможно, ссылка устарела.</p>
      <Link className="button" to="/">
        К заказам
      </Link>
    </div>
  );
}
