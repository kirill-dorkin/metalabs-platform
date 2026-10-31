// Карточка заказа на доске
import { Link } from "react-router-dom";
import type { Order } from "../api";
import { minutesAgo, money, timeAgo } from "../format";

const LATE_AFTER = 15; // минут: дольше — гость заждался

export default function OrderCard({ order }: { order: Order }) {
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
      </div>
    </li>
  );
}
