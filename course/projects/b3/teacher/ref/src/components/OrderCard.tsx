// Карточка заказа на доске
import { Link } from "react-router-dom";
import type { Order } from "../api";
// ═══ ЭТАП 3 · СМЕНА СТАТУСА
import { NEXT_STATUS } from "../api";
import { useSetStatus } from "../hooks";
// ═══ /3
import { minutesAgo, money, timeAgo } from "../format";

const LATE_AFTER = 15; // минут: дольше — гость заждался

export default function OrderCard({ order }: { order: Order }) {
  // ═══ ЭТАП 3 · СМЕНА СТАТУСА
  const setStatus = useSetStatus();
  const next = NEXT_STATUS[order.status];
  // ═══ /3
  const late = order.status !== "ready" && minutesAgo(order.createdAt) > LATE_AFTER;

  return (
    <li className={`order order--${order.status}${late ? " order--late" : ""}`}>
      <div className="order__top">
        <Link className="order__number" to={`/orders/${order.id}`}>
          №{order.number}
        </Link>
        <span className="order__time">{timeAgo(order.createdAt)}</span>
      </div>
      <div className="order__customer">
        {order.customer.name}
        {order.delivery === "delivery" ? <span className="chip chip--delivery">доставка</span> : <span className="chip">с собой</span>}
      </div>
      <ul className="order__items">
        {order.items.map((i) => (
          <li key={i.productId}>
            <b>{i.qty} ×</b> {i.title}
          </li>
        ))}
      </ul>
      {order.comment && <p className="order__comment">💬 {order.comment}</p>}
      <div className="order__bottom">
        <span className="order__total">{money(order.total)}</span>
        {/* ═══ ЭТАП 3 · СМЕНА СТАТУСА ═══ */}
        {next && (
          <button className="button button--small" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: order.id, status: next.to })}>
            {setStatus.isPending ? "…" : next.action}
          </button>
        )}
        {/* ═══ /3 ═══ */}
      </div>
      {/* ═══ ЭТАП 3 · СМЕНА СТАТУСА ═══ */}
      {setStatus.isError && <p className="error">{setStatus.error.message}</p>}
      {/* ═══ /3 ═══ */}
    </li>
  );
}
